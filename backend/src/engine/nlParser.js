/**
 * CloudWise — Optional AI Bonus: Plain-English Workload Parser
 *
 * Uses a free Hugging Face Inference API model when HF_API_TOKEN is configured.
 * If HF_API_TOKEN is not set (or the remote call fails/times out), falls back
 * gracefully to a deterministic local natural-language parser so the feature
 * always works at zero cost without requiring a credit card.
 */

const { WORKLOAD_TEMPLATES } = require('../config/cloudParams');

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function deterministicParse(text) {
  const lower = text.toLowerCase();

  // Start from closest template
  let baseTemplate = WORKLOAD_TEMPLATES[1]; // Food delivery default
  let detectedName = 'Custom AI Workload';

// Detect custom workload names
const nameMatch = text.match(
  /(?:named|called|name is)\s+([a-zA-Z0-9\s-]{3,60}?)(?=\s+(?:for|with|serving)\b|[,.;]|$)/i
);

if (nameMatch) {
  detectedName = nameMatch[1].trim();
}


  if (/(college|erp|university|campus|student|attendance|exam|portal|lms)/i.test(lower)) {
    baseTemplate = WORKLOAD_TEMPLATES[0];
    detectedName = 'College ERP Workload';
  } else if (/(food|delivery|restaurant|zomato|swiggy|order|lunch|dinner)/i.test(lower)) {
    baseTemplate = WORKLOAD_TEMPLATES[1];
    detectedName = 'Food Delivery Platform';
  } else if (/(ecommerce|e-commerce|shop|store|sale|flash|checkout|retail|cart)/i.test(lower)) {
    baseTemplate = WORKLOAD_TEMPLATES[2];
    detectedName = 'E-Commerce Storefront';
  } else if (/(saas|mvp|internal|small|startup|crm|dashboard|tool)/i.test(lower)) {
    baseTemplate = WORKLOAD_TEMPLATES[3];
    detectedName = 'Startup SaaS MVP';
  } else if (/(research|lab|community|shared|consortium|partner)/i.test(lower)) {
    baseTemplate = WORKLOAD_TEMPLATES[4];
    detectedName = 'Shared Research Platform';
  }

  // Give priority to the custom workload name
if (nameMatch) {
  detectedName = nameMatch[1].trim();
}
  let users = baseTemplate.users;
  const usersMatch = lower.match(/(\d[\d,]*)\s*(?:active\s*)?(?:users|students|customers|people|members|employees|seats)/i);
  if (usersMatch) {
    users = clamp(parseInt(usersMatch[1].replace(/,/g, ''), 10), 1, 1000000);
  }

  // Extract storage GB (supports TB)
  let storageGb = baseTemplate.storageGb;
  const storageMatch = lower.match(/(\d+(?:\.\d+)?)\s*(tb|gb)\s*(?:of\s*)?(?:storage|disk|db|database|files?)/i)
    || lower.match(/(?:storage|disk|database)\s*(?:of|:)?\s*(\d+(?:\.\d+)?)\s*(tb|gb)/i);
  if (storageMatch) {
    const val = parseFloat(storageMatch[1]);
    storageGb = clamp(storageMatch[2].toLowerCase() === 'tb' ? val * 1024 : val, 0, 1000000);
  }

  // Extract data transfer out GB (supports TB)
  let dataOutGb = baseTemplate.dataOutGb;
  const transferMatch = lower.match(/(\d+(?:\.\d+)?)\s*(tb|gb)\s*(?:of\s*)?(?:data[\s-]*out|transfer|egress|bandwidth|outbound)/i)
    || lower.match(/(?:data[\s-]*out|transfer|egress|bandwidth|outbound)\s*(?:of|:)?\s*(\d+(?:\.\d+)?)\s*(tb|gb)/i);
  if (transferMatch) {
    const val = parseFloat(transferMatch[1]);
    dataOutGb = clamp(transferMatch[2].toLowerCase() === 'tb' ? val * 1024 : val, 0, 1000000);
  }

  // Extract peak req/s and scale template curve proportionally
  let trafficCurve = [...baseTemplate.trafficCurve];
  const rpsMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:req\/s|rps|requests?\s*(?:per|\/)\s*(?:sec|second|s))/i);
  if (rpsMatch) {
    const targetPeak = clamp(parseFloat(rpsMatch[1]), 1, 100000);
    const currentPeak = Math.max(...trafficCurve, 1);
    const scale = targetPeak / currentPeak;
    trafficCurve = trafficCurve.map((v) => Math.max(1, Math.round(v * scale)));
  }

  // Flags
  const osControl = /\b(os[\s-]*control|root\s*access|custom\s*os|linux\s*kernel|docker\s*host|ssh|full\s*vm|sysadmin)\b/i.test(lower)
    ? true
    : /\b(no\s*os|without\s*os|managed\s*only)\b/i.test(lower)
      ? false
      : baseTemplate.osControl;

  const dataOnCampus = /\b(on[\s-]*campus|on[\s-]*prem|on[\s-]*premise|stay\s*(?:on|in)\s*campus|local\s*data|data\s*residency|campus\s*only|private\s*data)\b/i.test(lower)
    ? true
    : /\b(public\s*cloud|no\s*residency|anywhere)\b/i.test(lower)
      ? false
      : baseTemplate.dataOnCampus;

  const communityShared = /\b(community|shared\s*across|partner\s*colleges|multi[\s-]*college|consortium|inter[\s-]*college)\b/i.test(lower)
    ? true
    : baseTemplate.communityShared;

  // VM size hint
  let vmSize = baseTemplate.vmSize;
  const maxRps = Math.max(...trafficCurve);
  if (/\b(large\s*vm|vm\s*large|8\s*vcpu)\b/i.test(lower) || maxRps >= 450) {
    vmSize = 'large';
  } else if (/\b(small\s*vm|vm\s*small|2\s*vcpu)\b/i.test(lower) || maxRps <= 80) {
    vmSize = 'small';
  } else if (/\b(medium\s*vm|vm\s*medium|4\s*vcpu)\b/i.test(lower)) {
    vmSize = 'medium';
  }

  return {
    source: 'local-nlp-parser',
    modelUsed: 'Built-in deterministic extractor (free, zero API key required)',
    workload: {
      name: detectedName,
      description: text.slice(0, 300),
      templateUsed: baseTemplate.id,
      users,
      storageGb: Math.round(storageGb),
      dataOutGb: Math.round(dataOutGb),
      osControl,
      dataOnCampus,
      communityShared,
      vmSize,
      trafficCurve,
    },
    notes: [
      `Matched base traffic pattern: ${baseTemplate.name}.`,
      `Detected ${users} users, ${Math.round(storageGb)} GB storage, ${Math.round(dataOutGb)} GB transfer, peak ${Math.max(...trafficCurve)} req/s.`,
    ],
  };
}

async function parseWithHuggingFace(text) {
  const token = process.env.HF_API_TOKEN;
  const modelId = process.env.HF_MODEL_ID || 'mistralai/Mistral-7B-Instruct-v0.3';

  if (!token) {
    return null;
  }

  const prompt = [
    'Extract a cloud workload JSON object from the description below.',
    'Return ONLY valid JSON with keys:',
    'name (string), users (integer), storageGb (number), dataOutGb (number),',
    'osControl (boolean), dataOnCampus (boolean), communityShared (boolean),',
    'vmSize ("small"|"medium"|"large"), trafficCurve (array of 24 non-negative numbers representing req/s per hour from 0 to 23).',
    `Description: "${text.replace(/"/g, "'")}"`,
    'JSON:',
  ].join('\n');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`https://api-inference.huggingface.co/models/${modelId}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          max_new_tokens: 380,
          temperature: 0.1,
          return_full_text: false,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const payload = await response.json();
    const generated = Array.isArray(payload) ? payload[0]?.generated_text : payload?.generated_text;
    if (!generated || typeof generated !== 'string') {
      return null;
    }

    const jsonMatch = generated.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return null;
    }

    const parsed = JSON.parse(jsonMatch[0]);
    if (!Array.isArray(parsed.trafficCurve) || parsed.trafficCurve.length !== 24) {
      return null;
    }

    return {
      source: 'huggingface-inference-api',
      modelUsed: modelId,
      workload: {
        name: String(parsed.name || 'AI Parsed Workload').slice(0, 120),
        description: text.slice(0, 300),
        templateUsed: 'ai-parsed',
        users: clamp(Math.round(Number(parsed.users) || 200), 1, 1000000),
        storageGb: clamp(Number(parsed.storageGb) || 50, 0, 1000000),
        dataOutGb: clamp(Number(parsed.dataOutGb) || 100, 0, 1000000),
        osControl: Boolean(parsed.osControl),
        dataOnCampus: Boolean(parsed.dataOnCampus),
        communityShared: Boolean(parsed.communityShared),
        vmSize: ['small', 'medium', 'large'].includes(parsed.vmSize) ? parsed.vmSize : 'medium',
        trafficCurve: parsed.trafficCurve.map((v) => clamp(Math.round(Number(v) || 0), 0, 100000)),
      },
      notes: [`Parsed with Hugging Face free model (${modelId}). Review values before estimating.`],
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function parseWorkloadDescription(text) {
  const cleaned = typeof text === 'string' ? text.trim() : '';
  if (!cleaned || cleaned.length < 5) {
    return {
      error: 'Please enter a short workload description (at least 5 characters).',
    };
  }

  const hfResult = await parseWithHuggingFace(cleaned);
  if (hfResult) {
    return hfResult;
  }

  return deterministicParse(cleaned);
}

module.exports = {
  parseWorkloadDescription,
  deterministicParse,
};
