/*
 * Copyright Red Hat, Inc.
 * Licensed under the Apache License, Version 2.0 (the "License");
 */

import { catalogModuleRhoaiMcpCatalogProvider } from './module';

describe('RHOAI MCP Catalog provider module', () => {
  it('exports a backend module', () => {
    expect(catalogModuleRhoaiMcpCatalogProvider).toBeDefined();
  });
});
