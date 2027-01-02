"use client";
import { RouteError } from "./components/RouteError";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return <RouteError retry={retry} />;
}
