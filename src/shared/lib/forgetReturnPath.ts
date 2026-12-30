/** Apart from `returnPath`: every signed-in screen clears the path, few need to write or read it. */
export const RETURN_PATH_KEY = "trellis.returnPath";

export function forgetReturnPath(): void {
  try {
    window.localStorage.removeItem(RETURN_PATH_KEY);
  } catch {
    // Storage blocked: nothing was kept either.
  }
}
