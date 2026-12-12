import { unstable_rethrow } from "next/navigation";

/**
 * Calls a Server Action from the browser. When our server never answers, this
 * gives a message. Otherwise the error page would replace the form and
 * everything typed in it.
 */
export async function callServer<State>(
  call: () => Promise<State>,
): Promise<State | { message: string }> {
  try {
    return await call();
  } catch (error) {
    unstable_rethrow(error); // a redirect also arrives as an error
    return {
      message:
        "We couldn't reach the server. Check your connection and try again.",
    };
  }
}
