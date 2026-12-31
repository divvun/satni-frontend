import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import SatniMain from './SatniMain';

vi.mock('./StatusBar', () => ({ default: () => null }));
vi.mock('./Welcome', () => ({ WelcomeHeader: () => null }));
vi.mock('../features/article/ArticlesSheet', () => ({
  default: ({ lemma }: { lemma: string }) => <output>{lemma}</output>,
}));
vi.mock('../features/infinitestems/SearchInfo', () => ({
  default: () => null,
}));
vi.mock('../features/infinitestems/InfiniteStems.hooks', () => ({
  default: (search: string) => ({
    stems: search ? [{ stem: 'yleisö' }, { stem: 'yleisö(?)' }] : [],
  }),
}));
vi.mock('../operations/mutations/setSearchListClickedItem', () => ({
  default: vi.fn(),
}));
vi.mock('@apollo/client/react', () => ({ useQuery: () => ({}) }));
vi.mock('@sentry/react', () => ({
  ErrorBoundary: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('react-virtualized-auto-sizer', () => ({
  default: ({ children }: { children: (size: object) => ReactNode }) =>
    children({ height: 300, width: 300 }),
}));

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

const renderMain = (searchExpression = '') =>
  render(
    <BrowserRouter>
      <SatniMain
        searchExpression={searchExpression}
        setSearchExpression={vi.fn()}
      />
    </BrowserRouter>,
  );

it('opens a result containing (?) without turning it into a route pattern or query', () => {
  window.history.replaceState(null, '', '/?ref=test');
  renderMain('yleisö');
  fireEvent.click(screen.getByText('yleisö(?)'));
  expect(screen.getByRole('status')).toHaveTextContent('yleisö(?)');
  expect(window.location.search).toBe('?ref=test');
  expect(decodeURIComponent(window.location.pathname)).toBe('/yleisö(?)');
});

it.each([
  ['/yleisö(%3F)', 'yleisö(?)'],
  ['/gtfinsme/yleisö(%3F)', 'yleisö(?)'],
  ['/article/yleisö(%3F)', 'yleisö(?)'],
  ['/article/sámegiella', 'sámegiella'],
  ['/a(+)', 'a(+)'],
])('loads the complete lemma from %s', (path, lemma) => {
  window.history.replaceState(null, '', path);
  renderMain();
  expect(screen.getByRole('status')).toHaveTextContent(lemma);
  expect(window.location.pathname).not.toMatch(/^\/article\//);
});
