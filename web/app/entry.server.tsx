import { PassThrough } from "node:stream";
import { createReadableStreamFromReadable } from "@react-router/node";
import type { EntryContext } from "react-router";
import { ServerRouter } from "react-router";
import { renderToPipeableStream } from "react-dom/server";

const STREAM_TIMEOUT_MS = 5_000;
const ABORT_GRACE_MS = 1_000;
const HTML_CONTENT_TYPE = "text/html";

export const streamTimeout = STREAM_TIMEOUT_MS;

type RenderState = {
  statusCode: number;
  shellRendered: boolean;
};

/** Renders the full document. This entry does not import isbot. */
export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
): Response | Promise<Response> {
  if (request.method.toUpperCase() === "HEAD") {
    return new Response(null, { status: responseStatusCode, headers: responseHeaders });
  }
  return renderDocument(responseStatusCode, responseHeaders, routerContext, request.url);
}

function renderDocument(
  statusCode: number,
  headers: Headers,
  routerContext: EntryContext,
  url: string,
): Promise<Response> {
  const state: RenderState = { statusCode, shellRendered: false };
  return new Promise((resolve, reject) => {
    beginPipeableRender(state, headers, routerContext, url, resolve, reject);
  });
}

function beginPipeableRender(
  state: RenderState,
  headers: Headers,
  routerContext: EntryContext,
  url: string,
  resolve: (response: Response) => void,
  reject: (reason: unknown) => void,
): void {
  const timer: { id?: ReturnType<typeof setTimeout> } = {};
  const { pipe, abort } = renderToPipeableStream(
    <ServerRouter context={routerContext} url={url} />,
    {
      onAllReady() {
        finishDocument(state, headers, pipe, resolve, () => clearTimeout(timer.id));
      },
      onShellError: reject,
      onError(error: unknown) {
        noteRenderError(state, error);
      },
    },
  );
  timer.id = setTimeout(abort, STREAM_TIMEOUT_MS + ABORT_GRACE_MS);
}

function finishDocument(
  state: RenderState,
  headers: Headers,
  pipe: (body: PassThrough) => void,
  resolve: (response: Response) => void,
  done: () => void,
): void {
  state.shellRendered = true;
  resolve(pipedResponse(state.statusCode, headers, pipe, done));
}

function pipedResponse(
  status: number,
  headers: Headers,
  pipe: (body: PassThrough) => void,
  done: () => void,
): Response {
  const body = new PassThrough({
    final(callback) {
      done();
      callback();
    },
  });
  headers.set("Content-Type", HTML_CONTENT_TYPE);
  pipe(body);
  return new Response(createReadableStreamFromReadable(body), { headers, status });
}

function noteRenderError(state: RenderState, error: unknown): void {
  state.statusCode = 500;
  if (state.shellRendered) {
    console.error(error);
  }
}
