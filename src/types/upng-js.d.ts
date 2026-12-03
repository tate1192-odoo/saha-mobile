declare module 'upng-js' {
  interface UpngStatic {
    encode(
      buffers: ArrayBuffer[],
      width: number,
      height: number,
      colorCount?: number,
    ): ArrayBuffer;
  }

  const UPNG: UpngStatic;
  export default UPNG;
}
