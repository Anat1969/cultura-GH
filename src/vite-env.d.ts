/// <reference types="vite/client" />

// The A&I logo button (https://appofapp-gh.vercel.app/ai-menu.js).
declare namespace JSX {
  interface IntrinsicElements {
    // The shared cover (https://appofapp-gh.vercel.app/cover.js); content is set through the config property.
    'app-cover': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>;
    'ai-menu': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & { chat?: string; research?: string };
  }
}
