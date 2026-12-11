import type { FocusEvent } from 'react';
import type { Components } from 'react-markdown';

import { MarkdownTemplate } from '@/types/dashboard/template';

type Props = {
  editable: boolean;
  onSave: ({ prev, value }: { prev: string; value: string }) => void;
};
const editAble = ({ editable, onSave }: Props) => {
  if (!editable) return {};

  return {
    contentEditable: true,
    suppressContentEditableWarning: true,
    onFocus: (event: FocusEvent<HTMLElement>) => {
      event.currentTarget.dataset.previousValue =
        event.currentTarget.textContent ?? '';
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      const prev = event.currentTarget.dataset.previousValue ?? '';

      const value = event.currentTarget.textContent ?? '';

      if (prev !== value) {
        onSave({
          prev,
          value,
        });
      }
    },
  };
};

export const getMarkdownComponents = ({
  editable,
  onSave,
  style,
}: Props & { style: MarkdownTemplate }): Components => ({
  h1: ({ children }) => (
    <h1 {...editAble({ editable, onSave })} className={style.h1}>
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 {...editAble({ editable, onSave })} className={style.h2}>
      {children}
    </h2>
  ),

  p: ({ children }) => (
    <p {...editAble({ editable, onSave })} className={style.p}>
      {children}
    </p>
  ),

  hr: () => <hr className={style.hr} />,

  table: ({ children }) => (
    <div className="my-2 w-full overflow-x-auto">
      <table className={style.table}>{children}</table>
    </div>
  ),

  thead: ({ children }) => <thead className={style.thead}>{children}</thead>,

  tbody: ({ children }) => <tbody className={style.tbody}>{children}</tbody>,

  tr: ({ children }) => <tr className={style.tr}>{children}</tr>,

  th: ({ children }) => (
    <th {...editAble({ editable, onSave })} className={style.th}>
      {children}
    </th>
  ),

  td: ({ children }) => (
    <td {...editAble({ editable, onSave })} className={style.td}>
      {children}
    </td>
  ),

  strong: ({ children }) => (
    <strong className={style.strong}>{children}</strong>
  ),

  ul: ({ children }) => <ul className={style.ul}>{children}</ul>,

  li: ({ children }) => (
    <li className={style.li} {...editAble({ editable, onSave })}>
      {children}
    </li>
  ),
});
