/**
 * Disconnect a one-shot voice's private node chain once every source feeding it has ended, so the nodes can be
 * garbage-collected. Only pass nodes created for this voice (never shared buses).
 */
export function releaseVoice(sources: AudioScheduledSourceNode | AudioScheduledSourceNode[], nodes: AudioNode[]): void {
  const list = Array.isArray(sources) ? sources : [sources];
  let remaining = list.length;
  for (const src of list) {
    src.onended = () => {
      src.disconnect();
      if (--remaining > 0) return;
      for (const n of nodes) n.disconnect();
    };
  }
}
