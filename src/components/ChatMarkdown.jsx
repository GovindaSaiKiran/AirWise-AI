import { memo } from 'react';

/**
 * Lightweight, safe markdown renderer for AirWise AI chat responses.
 * Supports headings (### / ##), bullet lists (- / *), bold (**text**),
 * safe http(s) links ([label](url)), and paragraphs without raw HTML injection.
 */

function isSafeHttpUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch (_err) {
    return false;
  }
}

function renderInlineFormatting(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (isSafeHttpUrl(href)) {
        return (
          <a
            key={idx}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link-accent"
          >
            {label}
          </a>
        );
      }
      return <span key={idx}>{label}</span>;
    }

    return <span key={idx}>{part}</span>;
  });
}

function ChatMarkdownView({ content }) {
  if (!content) return null;

  const lines = String(content).split(/\r?\n/);
  const blocks = [];
  let listItems = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push({ type: 'list', items: listItems });
      listItems = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    if (/^#{1,3}\s+/.test(line)) {
      flushList();
      blocks.push({
        type: 'heading',
        text: line.replace(/^#{1,3}\s+/, ''),
      });
    } else if (/^[-*•]\s+/.test(line)) {
      listItems.push(line.replace(/^[-*•]\s+/, ''));
    } else {
      flushList();
      blocks.push({ type: 'paragraph', text: line });
    }
  }
  flushList();

  return (
    <div className="ai-markdown">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          return (
            <h4 key={idx} className="ai-md-heading">
              {renderInlineFormatting(block.text)}
            </h4>
          );
        }
        if (block.type === 'list') {
          return (
            <ul key={idx} className="ai-md-list">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineFormatting(item)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="ai-md-p">
            {renderInlineFormatting(block.text)}
          </p>
        );
      })}
    </div>
  );
}

/**
 * Memoized safe markdown renderer for AirWise AI chat bubbles.
 */
export const ChatMarkdown = memo(ChatMarkdownView);
