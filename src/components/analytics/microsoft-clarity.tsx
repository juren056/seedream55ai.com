const CLARITY_PROJECT_ID_PATTERN = /^[a-z0-9]+$/i;

export function MicrosoftClarity({ projectId }: { projectId: string }) {
  const id = projectId.trim();
  if (!CLARITY_PROJECT_ID_PATTERN.test(id)) return null;

  return (
    <script
      id="microsoft-clarity"
      type="text/javascript"
      dangerouslySetInnerHTML={{
        // Keep the queue available immediately; session recording must not
        // compete with first paint and initial application hydration.
        __html: `(function(c,l,a,r,i){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};var started=false;function load(){if(started)return;started=true;var t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;l.head.appendChild(t)}function schedule(){if(c.requestIdleCallback)c.requestIdleCallback(load,{timeout:2000});else c.setTimeout(load,0)}if(l.readyState==="complete")schedule();else c.addEventListener("load",schedule,{once:true});})(window,document,"clarity","script",${JSON.stringify(id)});`,
      }}
    />
  );
}
