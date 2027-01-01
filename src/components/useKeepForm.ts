import { startTransition } from "react";

/**
 * Submits without React's automatic form reset, so after an error every
 * field, dropdown, radio and chosen file stays exactly as the person left it.
 */
export const keepForm = (action: (data: FormData) => void) => (event: React.FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  startTransition(() => action(data));
};
