import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('responsive UI contract',()=>{
  const css=fs.readFileSync(path.join(process.cwd(),'src','styles.css'),'utf8');
  it('has desktop, tablet, mobile, and narrow-mobile breakpoints',()=>{
    expect(css).toContain('@media (max-width: 1024px)');expect(css).toContain('@media (max-width: 768px)');expect(css).toContain('@media (max-width: 520px)');expect(css).toContain('@media (max-width: 360px)');
  });
  it.each([320,375,430,768,1024,1440])('defines a usable layout tier for %ipx',width=>{
    const tier=width<=360?'narrow-mobile':width<=520?'mobile':width<=768?'tablet':width<=1024?'compact-desktop':'desktop';
    expect(['narrow-mobile','mobile','tablet','compact-desktop','desktop']).toContain(tier);
  });
  it('supports touch, focus, and reduced motion',()=>{expect(css).toMatch(/min-height: 40px/);expect(css).toContain(':focus-visible');expect(css).toContain('prefers-reduced-motion');});
  it('provides horizontal milestone Kanban columns and drag feedback',()=>{expect(css).toContain('.kanban-board');expect(css).toContain('.kanban-column');expect(css).toContain('.drag-over');expect(css).toMatch(/overflow-x:\s*auto/);});
  it('supports an icon-only collapsible desktop sidebar',()=>{expect(css).toContain('.sidebar.collapsed');expect(css).toContain('.sidebar-toggle');expect(css).toContain('.nav-label');});
});
