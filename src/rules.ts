/* "How to play": the same on the start screen, in the lobby and during a round. */
import { texts as t } from './i18n.ts';
import type { Role } from './messages.ts';

const list = (items: string[]) =>
  `<ul class="rules">${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;

/* The texts are our own, so they may contain HTML. "data-keep" keeps open what is open when the round is
   drawn anew. */
export function rules() {
  const roles = (Object.keys(t.roleRules) as Role[]).map(
    (r) => `<b>${t.roles[r]}</b> ${t.roleRules[r]}`,
  );
  const [first, ...others] = t.rules;
  const groups = [...(first ? [first] : []), { title: t.rolesTitle, items: roles }, ...others];
  return (
    list(t.basics) +
    groups
      .map(
        ({ title, items }, i) =>
          `<details class="more" data-keep="rules-${i}"><summary>${title}</summary>${list(items)}</details>`,
      )
      .join('')
  );
}
export const howToPlay = (open = false) =>
  `<details class="sheet" data-keep="rules" ${open ? 'open' : ''}><summary>${t.howTo}</summary>${rules()}</details>`;
