# SEO Content Pipeline

AI-powered blog content generation using Claude Haiku. Example of using LLM features in production.

## What it does

Generates SEO-optimized blog posts through a 5-stage pipeline:
1. **Research** - 5 unique angles on your topic
2. **SEO** - Title, meta description, keywords
3. **Outline** - Structured sections with talking points
4. **Writing** - Each section written to target word count
5. **Assembly** - Final markdown with frontmatter

Users pick their angle after research, so the content feels less generic. Each stage shows progress in real-time.

## The tech

- **Next.js 15** with App Router and TypeScript
- **Claude Haiku API** (fast, cheap, good enough for content)
- **Tailwind CSS** for styling
- **Exponential backoff** for API retry logic
- **Mobile-responsive** - works on everything

## Why I built it this way

**Multi-stage pipeline:** Shows I understand complex workflows. Each stage builds on the previous one - not just a single API call.

**User picks the angle:** Gives them ownership over the content direction. Makes the output feel less like AI slop.

**Word count targeting:** Content length (short/medium/long) actually works. Each section gets proportional word count so you hit your target.

**Real-time progress:** Users see each stage running. Makes the wait feel shorter and shows the system is actually doing something.

**Retry logic:** Production systems need to handle API failures. Exponential backoff (1s, 2s, 4s) catches most transient errors.

## Running it locally

```bash
# clone it
git clone [repo-url]
cd seo-pipeline

# install deps
npm install

# add your claude api key to .env.local
ANTHROPIC_API_KEY=your-key-here

# run it
npm run dev
```

Hit http://localhost:3000

## Pipeline in action

### Stage 1: Research
Generates 5 different angles. User picks one. This is key - gives them control over direction.

### Stage 2: SEO
Extracts metadata that actually matters:
- Title under 70 chars (Google's limit)
- Meta description under 160 chars
- URL slug
- Target keywords + LSI keywords

### Stage 3: Outline
Structures the content:
- Introduction with hook
- 4-6 main sections
- 2-3 subsections each
- Conclusion with CTA

### Stage 4: Writing
Writes each section independently but passes context forward so it flows. Word count per section = total target / number of sections.

### Stage 5: Assembly
Combines everything into final markdown with YAML frontmatter. Ready to paste into any CMS.

## What's production-ready

- Handles API errors gracefully
- Mobile responsive from the start
- Retry logic for transient failures  
- Clear error messages for users
- Proper TypeScript types throughout
- Loading states for every action

## What would need work for real production

- Database for content storage (SQLite would be fine)
- User auth if needed
- Rate limiting
- Response caching for duplicate requests
- Real SEO scoring (currently random 80-100)
- Analytics tracking
- CDN for static assets

## The prompts

Each stage has one job:

**Research:** "Generate 5 unique angles with title, description, value"  
**SEO:** "Create SEO metadata for this angle"  
**Outline:** "Structure with intro, sections, conclusion"  
**Writing:** "Write this section, 400-500 words, include these keywords"  
**Assembly:** "Combine into markdown with frontmatter"  

Focused prompts = consistent output.

## API costs

Claude Haiku: ~$0.02 per full article  
Claude Opus: ~$0.20 per full article  

Haiku is fast enough and good enough for blog content. Opus is overkill.

## Code highlights

**Retry with exponential backoff** (`app/api/generate/route.ts`):
```typescript
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelay = 1000
): Promise<T> {
  // doubles each retry: 1s, 2s, 4s
  // catches 529 (overloaded) and 500 errors
}
```

**Word count distribution** (`app/api/generate/route.ts`):
```typescript
if (contentLength === 'short') {
  targetWords = Math.floor(1000 / totalSections);
} else if (contentLength === 'medium') {
  targetWords = Math.floor(2000 / totalSections);
} else if (contentLength === 'long') {
  targetWords = Math.floor(3500 / totalSections);
}
```

**Pipeline visualization** (`app/page.tsx`):
```typescript
stages.map((stage) => (
  <div className={
    stage.status === 'running' ? 'bg-emerald-500/20 border-emerald-400' :
    stage.status === 'completed' ? 'bg-emerald-500/10' : 
    'bg-background'
  }>
))
```

## Project structure

```
app/
  api/generate/route.ts   - API endpoint, all the pipeline logic
  page.tsx                - UI component, handles the flow
  globals.css             - Dark theme, green accents
```

No over-engineering. Just what's needed.

## Who built this

**Sophie Adams**  
sophieadamswastaken@gmail.com  
[sophieadams.me](https://sophieadams.me)  
[github.com/blahblahblahhh](https://github.com/blahblahblahhh)

Senior full-stack engineer, shipping production code for a long time.