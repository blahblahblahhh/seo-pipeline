import { NextRequest, NextResponse } from 'next/server';

// Mock responses for demo purposes
const mockResponses: Record<string, any> = {
  research: [
    {
      title: "Zero-Waste Living: A Practical Guide for Busy Professionals",
      description: "How to implement zero-waste practices without sacrificing convenience in a fast-paced lifestyle.",
      value: "Addresses the time constraints and practical challenges young professionals face when trying to reduce waste."
    },
    {
      title: "Sustainable Tech: Green Gadgets and Digital Minimalism",
      description: "Exploring eco-friendly technology choices and reducing digital carbon footprint.",
      value: "Combines technology interests of young professionals with environmental consciousness."
    },
    {
      title: "Urban Gardening: Growing Food in Small Spaces",
      description: "Maximizing apartment balconies and windowsills for fresh produce.",
      value: "Perfect for city-dwelling professionals who want to grow their own food despite space limitations."
    },
    {
      title: "Sustainable Fashion on a Budget: Building an Eco-Conscious Wardrobe",
      description: "Creating a professional wardrobe that's both stylish and environmentally responsible.",
      value: "Helps young professionals maintain a professional appearance while supporting sustainable fashion."
    },
    {
      title: "Green Commuting: Eco-Friendly Transportation for Urban Professionals",
      description: "Comparing and optimizing sustainable transportation options for daily commutes.",
      value: "Directly addresses the daily commute challenge while reducing carbon footprint."
    }
  ],
  seo: {
    title: "Zero-Waste Living Guide for Busy Young Professionals | 2024",
    metaDescription: "Discover practical zero-waste strategies designed for busy professionals. Learn time-saving tips to reduce waste without sacrificing your fast-paced lifestyle.",
    slug: "zero-waste-living-busy-professionals",
    targetKeywords: [
      "zero waste lifestyle",
      "sustainable living tips",
      "eco-friendly professional",
      "zero waste for beginners",
      "sustainable living busy schedule",
      "reduce waste at work",
      "eco-conscious young professionals"
    ],
    semanticKeywords: [
      "environmental impact",
      "circular economy",
      "waste reduction strategies",
      "sustainable habits",
      "green living"
    ]
  },
  outline: {
    introduction: {
      points: [
        "Hook: The average professional generates 4.5 pounds of waste daily",
        "Why zero-waste matters for young professionals",
        "Overview of practical strategies covered"
      ]
    },
    sections: [
      {
        heading: "Understanding Zero-Waste Principles",
        subheadings: [
          "The 5 R's: Refuse, Reduce, Reuse, Recycle, Rot",
          "Setting Realistic Goals for Busy Schedules",
          "Common Misconceptions About Zero-Waste Living"
        ],
        points: [
          "Define zero-waste in practical terms",
          "Explain the hierarchy of waste prevention",
          "Address time and cost concerns"
        ]
      },
      {
        heading: "Zero-Waste at the Office",
        subheadings: [
          "Sustainable Lunch Solutions",
          "Paperless Productivity Tools",
          "Green Office Supplies and Alternatives"
        ],
        points: [
          "Meal prep strategies and reusable containers",
          "Digital tools to eliminate paper waste",
          "Eco-friendly office supply swaps"
        ]
      },
      {
        heading: "Home Strategies for Minimal Waste",
        subheadings: [
          "Kitchen and Food Waste Reduction",
          "Bathroom and Personal Care Swaps",
          "Sustainable Cleaning Solutions"
        ],
        points: [
          "Composting solutions for apartments",
          "DIY personal care products",
          "Multi-purpose cleaning ingredients"
        ]
      },
      {
        heading: "Shopping and Consumer Habits",
        subheadings: [
          "Bulk Shopping and Package-Free Stores",
          "Digital Alternatives to Physical Products",
          "Second-Hand and Sharing Economy"
        ],
        points: [
          "Finding and using bulk stores effectively",
          "Apps and services for waste reduction",
          "Community sharing initiatives"
        ]
      }
    ],
    conclusion: {
      points: [
        "Recap key strategies for busy professionals",
        "Long-term impact of small changes",
        "Call-to-action: Start with one change this week"
      ]
    }
  }
};

export async function POST(req: NextRequest) {
  try {
    const { topic, audience, tone, stage, context } = await req.json();

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));

    switch (stage) {
      case 'research':
        return NextResponse.json({ data: mockResponses.research });

      case 'seo':
        return NextResponse.json({ data: mockResponses.seo });

      case 'outline':
        return NextResponse.json({ data: mockResponses.outline });

      case 'writing':
        const { section } = context;
        const mockContent = `## ${section.heading}

This section explores the essential aspects of ${section.heading.toLowerCase()}. As young professionals navigating busy schedules, implementing sustainable practices requires strategic planning and smart choices.

${section.subheadings ? section.subheadings.map((sub: string) => `
### ${sub}

Understanding ${sub.toLowerCase()} is crucial for maintaining a sustainable lifestyle. Recent studies show that young professionals who adopt these practices report higher satisfaction and reduced environmental impact.

Key strategies include:
- Implementing systematic approaches to reduce waste
- Leveraging technology for sustainability
- Building habits that align with professional demands
- Creating measurable impact through consistent actions
`).join('\n') : ''}

By focusing on these practical approaches, busy professionals can make significant environmental contributions without sacrificing productivity or convenience.`;
        
        return NextResponse.json({ data: mockContent });

      case 'assembly':
        const finalMarkdown = `---
title: ${context.metadata.title}
description: ${context.metadata.metaDescription}
slug: ${context.metadata.slug}
date: ${context.metadata.date}
author: ${context.metadata.author}
tags: ${context.metadata.targetKeywords.join(', ')}
---

# ${context.metadata.title}

${context.sections}

---

*Remember: Every small step towards sustainability counts. Start your zero-waste journey today and inspire others in your professional network to join the movement.*`;

        return NextResponse.json({ data: finalMarkdown });

      default:
        return NextResponse.json({ error: 'Invalid stage' }, { status: 400 });
    }
  } catch (error) {
    console.error('Mock API error:', error);
    return NextResponse.json(
      { error: 'Failed to generate content' },
      { status: 500 }
    );
  }
}