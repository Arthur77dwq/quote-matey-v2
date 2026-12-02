import { type Components } from 'react-markdown';

export const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="text-lg font-bold text-neutral-900">{children}</h1>
  ),

  h2: ({ children }) => (
    <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-neutral-800">
      {children}
    </h2>
  ),

  p: ({ children }) => (
    <p className="text-xs leading-relaxed text-neutral-600">{children}</p>
  ),

  hr: () => <hr className="my-4 border-neutral-200" />,

  table: ({ children }) => (
    <div className="my-2 w-full overflow-x-auto">
      <table className="w-full border-collapse text-xs">{children}</table>
    </div>
  ),

  thead: ({ children }) => (
    <thead className="border-b border-neutral-200">{children}</thead>
  ),

  tbody: ({ children }) => (
    <tbody className="divide-y divide-neutral-100">{children}</tbody>
  ),

  tr: ({ children }) => <tr>{children}</tr>,

  th: ({ children }) => (
    <th className="px-2 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-neutral-500 first:pl-0 last:text-right last:pr-0">
      {children}
    </th>
  ),

  td: ({ children }) => (
    <td className="px-2 py-2 text-neutral-700 first:pl-0 last:text-right last:pr-0">
      {children}
    </td>
  ),

  strong: ({ children }) => (
    <strong className="font-bold text-neutral-900">{children}</strong>
  ),

  ul: ({ children }) => (
    <ul className="my-2 list-disc space-y-1 pl-4 text-xs text-neutral-600">
      {children}
    </ul>
  ),

  li: ({ children }) => <li>{children}</li>,
};
