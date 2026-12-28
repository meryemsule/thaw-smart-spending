export async function exportPdf(html: string) {
  const frame = document.createElement("iframe");
  frame.title = "THAW PDF";
  frame.style.cssText =
    "position:fixed;left:-200vw;top:0;width:794px;height:1123px;border:0";
  await new Promise<void>((resolve, reject) => {
    frame.onload = () => {
      const win = frame.contentWindow;
      if (!win) {
        frame.remove();
        reject(new Error("Print unavailable"));
        return;
      }
      win.onafterprint = () => frame.remove();
      try {
        win.focus();
        win.print();
        resolve();
      } catch (error) {
        frame.remove();
        reject(error);
      }
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  });
}
