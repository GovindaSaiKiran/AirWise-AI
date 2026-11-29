import { memo } from 'react';

/**
 * Lightweight, safe markdown renderer for AirWise AI chat responses.
 * Supports headings (### / ##), bullet lists (- / *), bold (**text**),
 * safe http(s) links ([label](url)), and paragraphs without raw HTML injection.
 */

function normalizeSafeHttpUrl(rawUrl) {
  try {
    const trimmed = String(rawUrl || '').trim();
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return trimmed === parsed.origin ? parsed.origin : parsed.href;
  } catch (_err) {
    return null;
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
      const safeHref = normalizeSafeHttpUrl(href);
      if (safeHref) {
        return (
          <a
            key={idx}
            href={safeHref}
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

function parseMarkdownBlocks(content) {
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

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      flushList();
      blocks.push({ type: 'heading', level: headingMatch[1].length, text: headingMatch[2] });
    } else if (/^[-*•]\s+/.test(line)) {
      listItems.push(line.replace(/^[-*•]\s+/, ''));
    } else {
      flushList();
      blocks.push({ type: 'paragraph', text: line });
    }
  }
  flushList();
  return blocks;
}

function ChatMarkdownView({ content }) {
  if (!content) return null;

  const blocks = parseMarkdownBlocks(content);
  const headingLevels = blocks.filter((b) => b.type === 'heading').map((b) => b.level);
  const baseHeadingLevel = headingLevels.length > 0 ? Math.min(...headingLevels) : 3;

  return (
    <div className="ai-markdown">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          const HeadingTag = block.level > baseHeadingLevel ? 'h4' : 'h3';
          return (
            <HeadingTag key={idx} className="ai-md-heading">
              {renderInlineFormatting(block.text)}
            </HeadingTag>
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
