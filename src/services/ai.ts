import { Snippet } from '@/types';
import { getApiKey, getPreferences } from '@/services/preferences';

function localExplanation(snippet: Snippet) {
  const lines = snippet.code.split('\n').filter((line) => line.trim()).length;
  const hasAsync = /\basync\b|await\s/.test(snippet.code);
  const hasErrors = /try\s*{|catch\s*\(/.test(snippet.code);
  const hasTypes = /:\s*[A-Za-z_][A-Za-z0-9_<>,\s]*/.test(snippet.code);

  const suggestions = [
    hasErrors ? 'Error handling is already present; verify that failures surface useful messages.' : 'Consider adding explicit error handling around I/O or async work.',
    hasTypes ? 'The snippet appears typed; keep exported types close to the public API.' : 'Add type annotations where the snippet will be reused across files.',
    hasAsync ? 'Async behavior is present; document cancellation or retry expectations if this becomes shared utility code.' : 'If this touches external state later, make side effects explicit.'
  ];

  return `Local draft

Explanation
This ${snippet.language} snippet named "${snippet.title}" contains ${lines} non-empty line${lines === 1 ? '' : 's'} and is tagged ${snippet.tags.join(', ') || 'without tags'}. It appears to be a reusable developer note or utility block that can be exported from the offline snippet library.

Summary
Review the main inputs, outputs, and side effects before dropping it into another project.

Improvement suggestions
- ${suggestions.join('\n- ')}

Add an API key in Settings to generate a provider-backed explanation.`;
}

function extractProviderText(payload: unknown) {
  if (!payload || typeof payload !== 'object') {
    return null;
  }

  const data = payload as {
    choices?: Array<{ message?: { content?: string } }>;
    output_text?: string;
    error?: { message?: string };
  };

  if (data.choices?.[0]?.message?.content) {
    return data.choices[0].message.content;
  }

  if (data.output_text) {
    return data.output_text;
  }

  return null;
}

export async function generateCodeExplanation(snippet: Snippet) {
  const apiKey = await getApiKey();
  const preferences = await getPreferences();

  if (!apiKey) {
    return localExplanation(snippet);
  }

  const response = await fetch(preferences.aiEndpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: preferences.aiModel,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content:
            'You explain code for developers. Return concise Markdown with sections: Explanation, Summary, Improvement suggestions.'
        },
        {
          role: 'user',
          content: `Title: ${snippet.title}
Language: ${snippet.language}
Tags: ${snippet.tags.join(', ')}

Code:
\`\`\`${snippet.language}
${snippet.code}
\`\`\``
        }
      ]
    })
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload
        ? (payload as { error?: { message?: string } }).error?.message
        : null;
    throw new Error(message || `AI request failed with status ${response.status}.`);
  }

  const content = extractProviderText(payload);
  if (!content) {
    throw new Error('AI provider returned an empty response.');
  }

  return content;
}
