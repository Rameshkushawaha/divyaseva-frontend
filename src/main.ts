import { platformBrowserDynamic } from "@angular/platform-browser-dynamic";
import { AppModule } from "./app/app.module";

/**
 * NgModule bootstrap (project convention: no standalone components).
 * platformBrowserDynamic + AppModule keep the classic Angular module
 * architecture the team asked for.
 */
platformBrowserDynamic()
  .bootstrapModule(AppModule)
  .catch((err) => console.error(err));
