export async function register(): Promise<void> {
  // Only the container image sets the variable (Dockerfile); elsewhere Next stops the server itself.
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_MANUAL_SIG_HANDLE) {
    const { registerGracefulStop } = await import("./shared/lib/gracefulStop.server");
    registerGracefulStop();
  }
}
