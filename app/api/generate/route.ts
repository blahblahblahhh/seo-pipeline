/**
 * SEO Content Pipeline API
 * 
 * 5-stage content generation using Claude Haiku - fast, cheap, good enough.
 * Each stage builds on the previous one:
 * 1. Research - generate angles/perspectives
 * 2. SEO - optimize for search (title, meta, keywords)
 * 3. Outline - structure the content
 * 4. Writing - generate each section with word count targets
 * 5. Assembly - combine into final markdown with frontmatter
 * 
 * Built this for a job app - shows I can work with LLMs in production,
 * handle multi-stage workflows, and make things that actually work.
 */

import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

// retry logic because claude gets overwhelmed sometimes - exponential backoff keeps us from hammering the API
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelay = 1000
): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      const isLastAttempt = i === maxRetries - 1;
      const isOverloaded = error?.status === 529;
      
      if (isLastAttempt || (!isOverloaded && error?.status !== 500)) {
        throw error;
      }
      
      // doubles each time: 1s, 2s, 4s - usually catches it on retry 2
      const delay = baseDelay * Math.pow(2, i);
      console.log(`Retrying after ${delay}ms (attempt ${i + 2}/${maxRetries})`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw new Error('Max retries exceeded');
}

export async function POST(req: NextRequest) {
  try {
    const { topic, audience, tone, stage, context } = await req.json();

    if (!topic) {
      return NextResponse.json({ error: 'Topic is required' }, { status: 400 });
    }

    let prompt = '';
    let systemPrompt = 'You are an expert SEO content writer and strategist.';

    switch (stage) {
      case 'research':
        // research phase - get 5 different angles so users have options
        // this makes the content feel less generic since they pick what resonates
        prompt = `Generate 5 unique and compelling angles/subtopics for writing about "${topic}".
        ${audience ? `Target audience: ${audience}.` : ''}
        ${tone ? `Tone: ${tone}.` : ''}
        
        For each angle, provide:
        1. A catchy working title
        2. A brief description (1-2 sentences)
        3. Why this angle would be valuable to readers
        
        Format your response as a JSON array with objects containing: title, description, value`;
        break;

      case 'seo':
        // seo phase - extract all the metadata google actually cares about
        // title under 70 chars, meta under 160, slug, keywords - the basics that work
        prompt = `Create SEO-optimized metadata for a blog post about: "${context.angle}"
        
        Generate:
        1. An SEO-optimized title (60-70 characters)
        2. A compelling meta description (150-160 characters)
        3. A URL slug (lowercase, hyphens, no special characters)
        4. 5-7 target keywords (including long-tail variations)
        5. 3-5 related semantic keywords
        
        Format your response as JSON with: title, metaDescription, slug, targetKeywords (array), semanticKeywords (array)`;
        break;

      case 'outline':
        // outline phase - structure before content
        // gives us consistent output and lets us write sections independently
        prompt = `Create a comprehensive blog post outline for: "${context.title}"
        
        Context:
        - Meta description: ${context.metaDescription}
        - Target keywords: ${context.targetKeywords?.join(', ')}
        
        Generate a structured outline with:
        - Introduction section
        - 4-6 main sections (H2 headings)
        - 2-3 subsections per main section (H3 headings)
        - Key points to cover in each section
        - A conclusion section
        
        Format as JSON with: introduction (object with points array), sections (array of objects with heading, subheadings array, and points array), conclusion (object with points array)`;
        break;

      case 'writing':
        const { sectionIndex, section, previousSections, contentLength } = context;
        
        // writing phase - the meat of it
        // calculate word count per section so we hit the target length
        // short = 800-1200 total, medium = 1500-2500, long = 3000+
        const totalSections = context.totalSections || 4;
        let targetWords = 400; // default
        
        if (contentLength === 'short') {
          targetWords = Math.floor(1000 / totalSections); // 800-1200 total
        } else if (contentLength === 'medium') {
          targetWords = Math.floor(2000 / totalSections); // 1500-2500 total
        } else if (contentLength === 'long') {
          targetWords = Math.floor(3500 / totalSections); // 3000+ total
        }
        
        const minWords = Math.floor(targetWords * 0.9);
        const maxWords = Math.floor(targetWords * 1.1);
        
        // build the prompt with specific word counts and context
        // pass previous sections so it flows naturally, not like 5 separate articles
        prompt = `Write the "${section.heading}" section for our blog post.
        
        Blog title: ${context.title}
        Content length requirement: ${contentLength || 'medium'}
        Target word count for this section: ${minWords}-${maxWords} words
        
        ${previousSections ? `Previously written sections for context:
        ${previousSections}
        
        ` : ''}
        
        Section outline:
        ${JSON.stringify(section, null, 2)}
        
        Write this section with:
        - Engaging, ${tone || 'professional'} tone
        - Natural incorporation of these keywords where relevant: ${context.targetKeywords?.join(', ')}
        - Proper H2/H3 markdown formatting
        - STRICT WORD COUNT: ${minWords}-${maxWords} words (currently section ${sectionIndex} of ${totalSections})
        - Actionable insights and examples
        - IMPORTANT: Complete all sentences and paragraphs fully. Do not cut off mid-sentence.
        - IMPORTANT: Stay within the word count limit to ensure the total article meets the ${contentLength || 'medium'} length requirement.
        
        Return only the complete markdown content for this section. Ensure the section ends with a complete sentence and meets the word count requirement.`;
        break;

      case 'assembly':
        const { sections, metadata } = context;
        
        // assembly phase - stitch it all together with frontmatter
        // this is where we add yaml headers for static site generators
        prompt = `Assemble and polish the final blog post.
        
        Metadata:
        ${JSON.stringify(metadata, null, 2)}
        
        Content sections:
        ${sections}
        
        Create the final markdown with:
        1. Proper frontmatter (YAML format)
        2. All sections properly formatted
        3. A compelling introduction if not already present
        4. A strong conclusion with a call-to-action
        5. Ensure smooth transitions between sections
        
        Return the complete markdown file content including frontmatter.`;
        break;

      default:
        return NextResponse.json({ error: 'Invalid stage' }, { status: 400 });
    }

    const message = await retryWithBackoff(async () => {
      return await anthropic.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 8192,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      });
    });

    const content = message.content[0].type === 'text' ? message.content[0].text : '';

    // parse the json from claude's response
    // try to extract json first, fall back to raw content if it fails
    if (['research', 'seo', 'outline'].includes(stage)) {
      try {
        // Extract JSON from the response
        const jsonMatch = content.match(/```json\n?([\s\S]*?)\n?```/) || content.match(/\{[\s\S]*\}/);
        const jsonStr = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : content;
        const parsed = JSON.parse(jsonStr);
        return NextResponse.json({ data: parsed });
      } catch (e) {
        // json parsing failed - just return the raw text
        // better to show something than error out
        console.error('JSON parsing error:', e);
        return NextResponse.json({ data: content });
      }
    }

    return NextResponse.json({ data: content });
  } catch (error: any) {
    console.error('API error:', error);
    
    // give users actual useful error messages instead of generic 500s
    let errorMessage = 'Failed to generate content';
    if (error?.status === 529) {
      errorMessage = 'API is currently overloaded. Please try again in a moment.';
    } else if (error?.status === 401) {
      errorMessage = 'API authentication failed. Please check your API key.';
    } else if (error?.status === 404) {
      errorMessage = 'Model not found. Please check the model name.';
    } else if (error?.message) {
      errorMessage = error.message;
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: error?.status || 500 }
    );
  }
}