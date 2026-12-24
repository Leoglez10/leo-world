/** A tiny stand-in for the AWS CLI: just what the first Nubi lab needs. Nothing leaves the browser. */
export type Result = { ok: boolean; output: string; bucket?: string };

export const EXAMPLE = 'aws s3 mb s3://mi-primer-bucket';

const HELP = `Crea un bucket, el contenedor donde S3 guarda archivos:
  ${EXAMPLE}
También sirven:
  aws s3api create-bucket --bucket mi-primer-bucket
  aws s3 ls`;

const fail = (output: string): Result => ({ ok: false, output });

function awsError(code: string, message: string) {
  return fail(`An error occurred (${code}) when calling the CreateBucket operation: ${message}`);
}

/** The S3 naming rules a person is likely to run into. */
function isBucketName(name: string) {
  return /^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(name) && !name.includes('..') && !/^\d+\.\d+\.\d+\.\d+$/.test(name);
}

function createBucket(name: string, buckets: readonly string[], output: string): Result {
  if (!isBucketName(name)) {
    return awsError('InvalidBucketName', 'The specified bucket is not valid.\nUsa de 3 a 63 caracteres: minúsculas, números y guiones.');
  }
  if (buckets.includes(name)) return awsError('BucketAlreadyOwnedByYou', 'Ese bucket ya existe y es tuyo. Prueba otro nombre.');
  return { ok: true, output, bucket: name };
}

export function run(line: string, buckets: readonly string[]): Result {
  const words = line.trim().split(/\s+/);
  const command = words.slice(0, 3).join(' ');

  if (command === 'ayuda') return { ok: true, output: HELP };
  if (command === 'pista') return { ok: true, output: `Prueba con: ${EXAMPLE}` };
  if (command === 'aws s3 ls') return { ok: true, output: buckets.join('\n') || 'Todavía no hay buckets.' };

  if (command === 'aws s3 mb') {
    const name = words[3]?.match(/^s3:\/\/(.+)$/)?.[1];
    if (!name) return fail(`Falta el nombre del bucket. Ejemplo: ${EXAMPLE}`);
    return createBucket(name, buckets, `make_bucket: ${name}`);
  }
  if (command === 'aws s3api create-bucket') {
    const flag = words.indexOf('--bucket');
    const name = flag > 0 ? words[flag + 1] : undefined;
    if (!name) return fail('Falta --bucket. Ejemplo: aws s3api create-bucket --bucket mi-primer-bucket');
    return createBucket(name, buckets, JSON.stringify({ Location: `/${name}` }, null, 4));
  }
  if (words[0] === 'aws') return fail('Este planeta solo conoce S3. Escribe "ayuda" para ver los comandos.');
  return fail('Aquí solo funcionan comandos de aws. Escribe "ayuda" o "pista".');
}
