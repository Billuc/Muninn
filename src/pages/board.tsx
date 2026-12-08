import { h } from "preact";
import { Island } from "noxt";
import BoardHeader from "../islands/BoardHeader";
import BlockList from "../islands/BlockList";
import AddBlock from "../islands/AddBlock";
import { useUtilsContext } from "noxt/runtime";

export default function BoardPage() {
  const { asset, page } = useUtilsContext();
  return (
    <html>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Muninn board</title>
        <link rel="stylesheet" href={asset("/assets/style.css")} />
      </head>
      <body>
        <main class="container">
          <nav><a href={page("/")}>Muninn</a></nav>
          <Island component={BoardHeader} props={{ boardId: "" }} />
          <Island component={AddBlock} props={{ boardId: "" }} />
          <Island component={BlockList} props={{ boardId: "" }} />
        </main>
      </body>
    </html>
  );
}
