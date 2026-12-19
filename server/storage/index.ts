import "server-only";

import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

function environmentValue(name: string) {
  const value = process.env[name]?.trim();
  return value?.replace(/^(['"])(.*)\1$/, "$2").trim();
}

let storage: { client: S3Client; bucket: string; endpointHost: string } | undefined;

function getStorage() {
  if (storage) return storage;
  const bucket = environmentValue("NEON_STORAGE_BUCKET") || environmentValue("S3_BUCKET_NAME") || "";
  const region = environmentValue("NEON_STORAGE_REGION") || environmentValue("AWS_REGION");
  const endpoint = environmentValue("NEON_STORAGE_ENDPOINT") || environmentValue("AWS_ENDPOINT_URL_S3") || "";
  const neonAccessKey = environmentValue("NEON_STORAGE_ACCESS_KEY_ID") ?? "";
  const neonSecretKey = environmentValue("NEON_STORAGE_SECRET_ACCESS_KEY") ?? "";
  const s3AccessKey = environmentValue("S3_ACCESS_KEY_ID") ?? "";
  const s3SecretKey = environmentValue("S3_SECRET_ACCESS_KEY") ?? "";
  const awsAccessKey = environmentValue("AWS_ACCESS_KEY_ID") ?? "";
  const awsSecretKey = environmentValue("AWS_SECRET_ACCESS_KEY") ?? "";
  const hasNeonKeys = Boolean(neonAccessKey || neonSecretKey);
  const hasS3Keys = Boolean(s3AccessKey || s3SecretKey);
  const credentialSource = hasNeonKeys ? "NEON_STORAGE" : hasS3Keys ? "S3" : "AWS";
  const accessKeyId = hasNeonKeys ? neonAccessKey : hasS3Keys ? s3AccessKey : awsAccessKey;
  const secretAccessKey = hasNeonKeys ? neonSecretKey : hasS3Keys ? s3SecretKey : awsSecretKey;
  const missingSettings = Object.entries({
    NEON_STORAGE_BUCKET: bucket,
    NEON_STORAGE_REGION: region,
    NEON_STORAGE_ENDPOINT: endpoint,
    [`${credentialSource}_ACCESS_KEY_ID`]: accessKeyId,
    [`${credentialSource}_SECRET_ACCESS_KEY`]: secretAccessKey
  }).filter(([, value]) => !value).map(([name]) => name);
  if (missingSettings.length) {
    throw new Error(`Neon Object Storage configuration is missing: ${missingSettings.join(", ")}`);
  }

  let endpointHost: string;
  try {
    endpointHost = new URL(endpoint).hostname;
  } catch {
    throw new Error("Neon Object Storage endpoint is not a valid URL");
  }

  const client = new S3Client({ region, endpoint, credentials: { accessKeyId, secretAccessKey }, forcePathStyle: true });
  storage = { client, bucket, endpointHost };
  console.info("[storage] Neon Object Storage client initialized", { credentialSource });
  return storage;
}

function storageError(error: unknown, endpointHost: string) {
  if (!(error instanceof Error)) return new Error("Neon Object Storage request failed");
  if (error.message.startsWith("Neon Object Storage ")) return error;
  const details = error as Error & {
    code?: string;
    cause?: { code?: string; name?: string };
    $metadata?: { httpStatusCode?: number };
  };
  const code = details.code ?? details.cause?.code ?? (details.name !== "Error" ? details.name : details.cause?.name) ?? "unknown";
  const status = details.$metadata?.httpStatusCode;
  return new Error(`Neon Object Storage request failed (${code}${status ? `, HTTP ${status}` : ""} at ${endpointHost})`);
}

export async function uploadProductImage(key: string, body: Buffer, contentType: string) {
  const { client, bucket, endpointHost } = getStorage();
  try {
    await client.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType
    }));
  } catch (error) {
    throw storageError(error, endpointHost);
  }
}

export async function deleteProductImage(key: string) {
  const { client, bucket } = getStorage();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export async function getProductImageUrl(key: string) {
  const { client, bucket, endpointHost } = getStorage();
  try {
    return await getSignedUrl(
      client,
      new GetObjectCommand({ Bucket: bucket, Key: key }),
      { expiresIn: 3600 }
    );
  } catch (error) {
    throw storageError(error, endpointHost);
  }
}

export async function readProductImage(key: string) {
  const { client, bucket, endpointHost } = getStorage();
  try {
    const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!response.Body) throw new Error("Neon Object Storage response did not contain an image body");
    const image = await response.Body.transformToByteArray();
    if (!image.byteLength) throw new Error("Neon Object Storage returned an empty image");
    return {
      contentType: response.ContentType ?? null,
      bytesRead: image.byteLength,
    };
  } catch (error) {
    throw storageError(error, endpointHost);
  }
}
