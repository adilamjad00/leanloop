declare module "brotli" {
  export function compress(input: Buffer | Uint8Array | string): Buffer;
  export function decompress(input: Buffer | Uint8Array): Buffer;
}
