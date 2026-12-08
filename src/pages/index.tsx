import { h } from "preact";
import { Island } from "noxt";
import BoardList from "../islands/BoardList";
import CreateBoard from "../islands/CreateBoard";
import { useUtilsContext } from "noxt/runtime";

export default function HomePage() {
  const { asset } = useUtilsContext();
  return (
    <html>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Muninn</title>
        <link rel="stylesheet" href={asset("/assets/style.css")} />
      </head>
      <body>
        <main class="container">
          <header class="page-header">
            <h1>Muninn</h1>
          </header>
          <Island component={CreateBoard} props={{}} />
          <Island component={BoardList} props={{}} />
        </main>
      </body>
    </html>
  );
}
