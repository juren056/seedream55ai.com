// Mount once in the document head: parser-executed initialization must run
// before the asynchronous site script. The SDK tracks History API navigation.
export function Plausible({
  domain,
  src = 'https://plausible.io/js/pa-BPZRtCCOh7oq9u8_C0816.js',
}: {
  domain: string;
  src?: string;
}) {
  if (!domain) return null;
  return (
    <>
      <script
        id="plausible-init"
        dangerouslySetInnerHTML={{
          __html: `window.plausible=window.plausible||function(){(window.plausible.q=window.plausible.q||[]).push(arguments)};window.plausible.init=window.plausible.init||function(i){window.plausible.o=i||{}};window.plausible.init();`,
        }}
      />
      <script id="plausible-loader" data-domain={domain} src={src} async />
    </>
  );
}
