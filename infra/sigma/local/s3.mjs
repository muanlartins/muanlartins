// The bucket for the Σ API's tests (jogos.test.mjs): what was put, in globalThis.__s3. Not in the zip.
export class PutObjectCommand {
  constructor(input) {
    this.input = input
  }
}
export class S3Client {
  async send({ input }) {
    ;(globalThis.__s3 ??= []).push(input)
  }
}
