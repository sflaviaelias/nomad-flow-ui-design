import { handleRequest } from "./core.ts";

Deno.serve((request: Request) => handleRequest(request, (name) => Deno.env.get(name)));
