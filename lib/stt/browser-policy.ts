/**
 * Whether the deployment allows on-device (browser) transcription. Shared by
 * the CSP in proxy.ts and the capability endpoint so they never disagree.
 * Default on; set SHOBAI_BROWSER_TRANSCRIPTION=off to disable.
 */
export function isBrowserTranscriptionEnabled(): boolean {
  return process.env.SHOBAI_BROWSER_TRANSCRIPTION?.trim().toLowerCase() !== "off";
}
