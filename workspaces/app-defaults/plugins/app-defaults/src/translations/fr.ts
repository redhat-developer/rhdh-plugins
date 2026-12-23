/*
 * Copyright Red Hat, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { createTranslationMessages } from '@backstage/frontend-plugin-api';
import { appDefaultsTranslationRef } from './ref';

/**
 * @internal
 */
export default createTranslationMessages({
  ref: appDefaultsTranslationRef,
  messages: {
    'catalog.emptyState.title': 'Aucun article du catalogue disponible',
    'catalog.emptyState.description':
      "Il n'y a pas encore d'entités de catalogue, ou vous n'avez pas l'autorisation d'en consulter. Elles apparaîtront ici une fois qu'elles seront enregistrées et que vous y aurez accès.",
    'catalog.emptyState.importButtonTitle': 'Enregistrer un composant',
    'catalogGraph.emptyState.title': 'Aucun article du catalogue disponible',
    'catalogGraph.emptyState.description':
      "Il n'y a pas encore d'entités de catalogue, ou vous n'avez pas l'autorisation d'en consulter. Le graphique du catalogue apparaîtra ici une fois qu'ils seront enregistrés et que vous y aurez accès.",
    'catalogGraph.emptyState.importButtonTitle': 'Enregistrer un composant',
    'scaffolder.emptyState.title': 'Aucun modèle disponible',
    'scaffolder.emptyState.description':
      "Il n'existe pas encore de modèles de logiciels, ou vous n'avez pas l'autorisation d'en consulter. Elles apparaîtront ici une fois qu'elles seront enregistrées et que vous y aurez accès.",
    'scaffolder.emptyState.importButtonTitle': 'Enregistrer un modèle',
    'scaffolder.tasks.columns.taskId': 'ID de tâche',
    'scaffolder.tasks.columns.template': 'Modèle',
    'scaffolder.tasks.columns.created': 'Créée',
    'scaffolder.tasks.columns.owner': 'Propriétaire',
    'scaffolder.tasks.columns.status': 'Statut',
    'scaffolder.tasks.filter.title': 'Filtres',
    'scaffolder.tasks.filter.label': 'Propriétaire de la tâche',
    'scaffolder.tasks.filter.owned': 'Les miennes',
    'scaffolder.tasks.filter.all': 'Toutes',
    'scaffolder.tasks.filter.allStatuses': 'Tous les statuts',
    'scaffolder.tasks.status.open': 'Ouverte',
    'scaffolder.tasks.status.processing': 'En cours',
    'scaffolder.tasks.status.completed': 'Terminée',
    'scaffolder.tasks.status.failed': 'Échouée',
    'scaffolder.tasks.status.cancelled': 'Annulée',
    'scaffolder.tasks.status.skipped': 'Ignorée',
    'scaffolder.tasks.unknownOwner': 'Inconnu',
    'scaffolder.tasks.emptyState': 'Aucune tâche trouvée',
    'apiDocs.emptyState.title': 'Aucune API disponible',
    'apiDocs.emptyState.description':
      "Il n'existe pas encore d'API, ou vous n'avez pas l'autorisation d'en consulter. Elles apparaîtront ici une fois qu'elles seront enregistrées et que vous y aurez accès.",
    'apiDocs.emptyState.importButtonTitle': 'Enregistrer une API',
    'docs.emptyState.title': 'Aucune documentation disponible',
    'docs.emptyState.description':
      "Aucune entité n'est encore documentée, ou vous n'avez pas l'autorisation d'en consulter. La documentation apparaîtra ici une fois que les entités comportant des annotations TechDocs seront enregistrées et que vous y aurez accès.",
    'docs.emptyState.importButtonTitle': 'Enregistrer un composant',
    'learningPaths.title': "Parcours d'apprentissage",
    'learningPaths.error.title': 'Impossible de récupérer les données',
    'learningPaths.error.unknownError': 'Erreur inconnue',
  },
});
