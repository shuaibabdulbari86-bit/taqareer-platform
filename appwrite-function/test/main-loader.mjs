export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'node-appwrite' || specifier === 'node-appwrite/file') {
    return { url: new URL('./main-sdk-mock.mjs', import.meta.url).href, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
