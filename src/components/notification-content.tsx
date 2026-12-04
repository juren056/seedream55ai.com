import '@/styles/notifications.css';

/** A small text renderer, not an HTML renderer: tags and URLs remain inert text. */
export function NotificationContent({ body }: { body: string }) {
  const paragraphs = body
    .replace(/\r\n?/g, '\n')
    .trim()
    .split(/\n\s*\n+/);
  return (
    <div className="notification-copy" data-notification-body>
      {paragraphs.map((paragraph, index) => (
        <p key={index}>
          {paragraph
            .split(/(\*\*[^*\n]+\*\*)/g)
            .map((part, i) =>
              part.startsWith('**') &&
              part.endsWith('**') &&
              part.length > 4 ? (
                <strong key={i}>{part.slice(2, -2)}</strong>
              ) : (
                part
              )
            )}
        </p>
      ))}
    </div>
  );
}
