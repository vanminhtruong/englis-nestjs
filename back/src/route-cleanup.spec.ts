import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { AppController } from './app.controller';
import { BackgroundController } from './modules/background/controllers/background.controller';
import { CategoryController } from './modules/category/category.controller';
import { VocabularyTabController } from './modules/vocabulary-tab/vocabulary-tab.controller';

function routes(Controller: { prototype: object }): string[] {
  return Object.values(Object.getOwnPropertyDescriptors(Controller.prototype))
    .filter(({ value }) => typeof value === 'function')
    .flatMap(({ value }) => {
      const method: RequestMethod | undefined = Reflect.getMetadata(METHOD_METADATA, value);
      const route: string | undefined = Reflect.getMetadata(PATH_METADATA, value);
      return method === undefined || route === undefined
        ? []
        : [RequestMethod[method] + ' ' + (route === '/' ? '/' : '/' + route)];
    });
}

describe('Routes retained after removing unused APIs', () => {
  it('keeps only the root probe and Android signed runtime challenge', () => {
    expect(routes(AppController)).toEqual(['GET /__runtime/challenge', 'GET /']);
  });

  it('keeps category listing, vocabulary details and mutations', () => {
    expect(routes(CategoryController)).toEqual([
      'GET /', 'GET /page', 'GET /:id/vocabularies', 'POST /bulk',
      'POST /', 'PUT /:id', 'DELETE /:id', 'PATCH /:id/pin',
    ]);
  });

  it('keeps background presets and personal background operations', () => {
    expect(routes(BackgroundController)).toEqual([
      'GET /', 'GET /page', 'GET /mine/page', 'GET /categories', 'GET /mine', 'POST /mine', 'POST /mine/from-url',
    ]);
  });

  it('keeps tab editing, assignment and replacement without legacy routes', () => {
    expect(routes(VocabularyTabController)).toEqual([
      'POST /', 'GET /', 'POST /assign', 'PATCH /:id', 'DELETE /:id',
      'PUT /vocabularies/:vocabularyId/tabs', 'POST /:id/vocabularies/:vocabularyId',
    ]);
  });
});
