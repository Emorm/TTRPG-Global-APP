/**
 * Web only: print an HTML document without leaving the app. expo-print on web prints the current
 * page, not the given HTML, so the sheet goes into a hidden frame and that frame is printed.
 * The browser's print dialog also offers "Save as PDF".
 */
export function printHtmlOnWeb(html: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    Object.assign(frame.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
    frame.onload = () => {
      const win = frame.contentWindow;
      if (!win) {
        frame.remove();
        reject(new Error('print frame'));
        return;
      }
      // Let fonts and layout settle before the dialog opens.
      setTimeout(() => {
        win.focus();
        win.print();
        // print() blocks until the dialog closes in most browsers; remove the frame afterwards.
        setTimeout(() => frame.remove(), 1000);
        resolve();
      }, 300);
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  });
}
