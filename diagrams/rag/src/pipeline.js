// The built-in pipeline: what each box says and where it starts.
// Saved and exported diagrams refer to these ids, so keep them when you reword.

const node = (id, flow, x, y, title, service, what, clues, check) =>
  ({ id, flow, position: { x, y }, title, service, what, clues, check });

export const NODES = [
  // Ingestion: runs when documents change.
  node('docs', 'ingest', 0, 0, 'Documents', 'Amazon S3',
    'The source files the assistant may answer from. Knowledge Bases can also connect to other sources, such as web pages and wikis.',
    ['Metadata files next to the documents allow filtering by team, date or product', 'Encrypt with KMS and limit access with IAM'],
    'Outdated answers: was the data source synced after the files changed?'),
  node('parse', 'ingest', 240, 0, 'Parse', 'Default parser, Data Automation or a model',
    'Turns each file into text. Tables, scans and images need more than the default text parser.',
    ['Tables, charts or images inside documents: advanced parsing with Bedrock Data Automation or a foundation model', 'PII should be found or removed before it is indexed (Comprehend, Macie)'],
    'Missing facts that are in a table or picture: the parser probably dropped them.'),
  node('chunk', 'ingest', 480, 0, 'Chunk', 'Knowledge Bases chunking',
    'Splits the text into passages small enough to retrieve precisely and large enough to make sense alone.',
    ['Long structured documents: hierarchical chunking (search small, return the parent)', 'Topic shifts inside a document: semantic chunking', 'Your own splitting rules: a Lambda transformation'],
    'Answers miss context or include noise: change chunk size, overlap or strategy.'),
  node('embed', 'ingest', 720, 0, 'Embed chunks', 'Embedding model, e.g. Titan Text Embeddings',
    'Turns each chunk into a vector, a list of numbers that places similar meanings close together.',
    ['Use the same embedding model for documents and questions', 'Fewer dimensions cost less to store and search, with some loss of detail'],
    'Changing the embedding model means embedding every document again.'),
  node('store', 'both', 960, 160, 'Vector store', 'OpenSearch, Aurora pgvector, S3 Vectors',
    'Keeps vectors, the original text and metadata, and finds the nearest matches to a question.',
    ['Keyword plus meaning search: hybrid search', 'SQL data alongside vectors: Aurora PostgreSQL with pgvector', 'Large and rarely queried, lowest cost: S3 Vectors'],
    'Some vector stores bill by the hour even when idle. Delete lab stores after use.'),

  // Query: runs for every question.
  node('user', 'query', 0, 320, 'Question', 'Your application',
    'A person asks something. The application calls your API.',
    ['Show tokens as they arrive: streaming with WebSockets or server-sent events'],
    'Slow to feel responsive: stream the answer.'),
  node('api', 'query', 240, 320, 'API and orchestration', 'API Gateway and Lambda',
    'Authenticates the caller, then runs the steps: check, retrieve, build the prompt, generate. Retrieve and RetrieveAndGenerate are the Knowledge Bases APIs.',
    ['Full control of the prompt: Retrieve, then call the model yourself', 'Least code, with citations: RetrieveAndGenerate', 'Throttling: exponential backoff and a fallback'],
    'Trace slow requests with X-Ray.'),
  node('guardIn', 'query', 480, 320, 'Input guardrail', 'Amazon Bedrock Guardrails',
    'Checks the question before any work is done with it.',
    ['Block topics, harmful content and prompt attacks', 'A model outside Bedrock: the ApplyGuardrail API'],
    'Good questions refused: loosen the filter strength or the denied topic wording.'),
  node('embedQ', 'query', 720, 320, 'Embed question', 'Same embedding model',
    'Turns the question into a vector so it can be compared with the chunks.',
    ['Rewriting or splitting a complex question first improves retrieval', 'Repeated similar questions: semantic caching'],
    'Poor matches: confirm this is the model that embedded the documents.'),
  node('retrieve', 'query', 960, 320, 'Retrieve', 'Vector or hybrid search',
    'Fetches the closest chunks from the vector store, optionally filtered by metadata.',
    ['Exact product codes or names missed: hybrid search', 'Only one team or product: metadata filtering', 'More results give more context and cost more tokens'],
    'Bad answers: look at what was retrieved before blaming the model.'),
  node('rerank', 'query', 960, 480, 'Rerank', 'Reranker model in Bedrock',
    'Reorders the retrieved chunks by how well each answers the question, so only the best go on. This step is optional.',
    ['Right chunk retrieved but ranked low: add a reranker', 'Costs one more call and some latency'],
    'Compare quality with and without it on a fixed set of questions.'),
  node('prompt', 'query', 720, 480, 'Build prompt', 'Prompt Management',
    'Combines the instructions, the retrieved chunks and the question.',
    ['Versioned, approved, reusable prompts: Prompt Management', 'Same long prefix every time: prompt caching'],
    'Context too long: send fewer or smaller chunks.'),
  node('model', 'query', 480, 480, 'Generate', 'Foundation model in Bedrock',
    'Writes the answer from the context it was given.',
    ['One request shape across models: Converse API', 'Throttling or a Region problem: cross-Region inference', 'Mixed easy and hard questions: route by complexity'],
    'Cut-off answers: check the stop reason and the max tokens setting.'),
  node('guardOut', 'query', 240, 480, 'Output guardrail', 'Guardrails grounding check',
    'Checks the answer before the user sees it.',
    ['Facts not found in the retrieved text: contextual grounding check', 'Hide personal data: sensitive information filters'],
    'Keep prompts and responses with model invocation logging.'),
  node('answer', 'query', 0, 480, 'Answer', 'With citations',
    'The reply, with links to the source passages so a person can check it.',
    ['Transparency: show sources', 'Quality over time: RAG evaluation on a golden set of questions'],
    'Collect ratings; turn bad answers into new test questions.'),
];

// [from, to, from side, to side, flow]
const LINKS = [
  ['docs', 'parse', 'r', 'l', 'ingest'],
  ['parse', 'chunk', 'r', 'l', 'ingest'],
  ['chunk', 'embed', 'r', 'l', 'ingest'],
  ['embed', 'store', 'r', 't', 'ingest'],
  ['user', 'api', 'r', 'l', 'query'],
  ['api', 'guardIn', 'r', 'l', 'query'],
  ['guardIn', 'embedQ', 'r', 'l', 'query'],
  ['embedQ', 'retrieve', 'r', 'l', 'query'],
  ['store', 'retrieve', 'b', 't', 'query'],
  ['retrieve', 'rerank', 'b', 't', 'query'],
  ['rerank', 'prompt', 'l', 'r', 'query'],
  ['prompt', 'model', 'l', 'r', 'query'],
  ['model', 'guardOut', 'l', 'r', 'query'],
  ['guardOut', 'answer', 'l', 'r', 'query'],
];

export const EDGES = LINKS.map(([source, target, sourceHandle, targetHandle, flow]) =>
  ({ id: `${source}-${target}`, source, target, sourceHandle, targetHandle, data: { flow } }));

// Walkthrough order. The vector store ends ingestion and feeds retrieval.
export const STEPS = {
  ingest: ['docs', 'parse', 'chunk', 'embed', 'store'],
  query: ['user', 'api', 'guardIn', 'embedQ', 'retrieve', 'rerank', 'prompt', 'model', 'guardOut', 'answer'],
};
