import { h } from "preact";
import { Island } from "noxt";
import BoardList from "../islands/BoardList";
import CreateBoard from "../islands/CreateBoard";
import { useUtilsContext } from "noxt/runtime";

export default function HomePage() {
  const { asset, page } = useUtilsContext();
  return (
    <html>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Muninn</title>
        <link
          rel="icon"
          href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22><rect width=%2232%22 height=%2232%22 rx=%226%22 fill=%22%23202124%22/><circle cx=%2216%22 cy=%2216%22 r=%226%22 fill=%22white%22/></svg>"
        />
        <link rel="stylesheet" href={asset("/assets/style.css")} />
      </head>
      <body>
        <main class="container">
          <header class="page-header">
            <h1>Muninn</h1>
            <a href={page("/calendar")}>Calendar</a>
          </header>
          <Island component={CreateBoard} props={{}} />
          <Island component={BoardList} props={{}} />
        </main>
      </body>
    </html>
  );
}
