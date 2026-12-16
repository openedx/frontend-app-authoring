// jsdom has no fetch API, and react-router's data routers build a `Request` for every navigation that runs a loader,
// so tests that render the route tree need Node's own. As in frontend-app-learning.
// This file can be removed if https://github.com/jsdom/jsdom/issues/1724 is resolved.
import jsdom from 'jest-environment-jsdom';

const JSDOMEnvironment = jsdom.default;

export default class JSDOMEnvironmentWithNodeFetch extends JSDOMEnvironment {
  constructor(...args) {
    super(...args);
    this.global.AbortController = AbortController;
    this.global.AbortSignal = AbortSignal;
    this.global.fetch = fetch;
    this.global.Headers = Headers;
    this.global.Request = Request;
    this.global.Response = Response;
  }
}
