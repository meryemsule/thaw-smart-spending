export default {
  addEventListener(fn: (value: { isConnected: boolean }) => void) {
    const handle = () => fn({ isConnected: navigator.onLine });
    window.addEventListener("online", handle);
    window.addEventListener("offline", handle);
    handle();
    return () => {
      window.removeEventListener("online", handle);
      window.removeEventListener("offline", handle);
    };
  },
};
