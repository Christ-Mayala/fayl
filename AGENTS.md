<!-- DEVMEMORY:BEGIN -->
# DevMemory - Instructions permanentes

Mémoire centrale de ce projet :
$MemoryPath

Avant toute intervention :
1. Lire intégralement $MemoryPath\PROJECT_CONTEXT.md.
2. Lire $MemoryPath\ARCHITECTURE.md.
3. Lire $MemoryPath\TECHNICAL_DECISIONS.md.
4. Lire $MemoryPath\DEVELOPMENT_LOG.md.
5. Lire $MemoryPath\TODO.md.
6. Lire $MemoryPath\SESSION_HANDOFF.md.
7. Consulter Graphify si son MCP est réellement disponible. Sinon, ne pas prétendre l'avoir utilisé.

Pendant le développement :
- Respecter les décisions techniques enregistrées.
- Ne jamais inventer des travaux, tests ou résultats.
- Mettre à jour DEVELOPMENT_LOG.md après chaque changement significatif.
- Mettre à jour TECHNICAL_DECISIONS.md lorsqu'une décision importante est prise.
- Actualiser TODO.md lorsque l'état des tâches change.
- Ne jamais écraser les informations existantes sans les examiner.

Avant de terminer une session :
- Actualiser SESSION_HANDOFF.md avec les travaux réalisés, les fichiers modifiés, les tests réellement exécutés, les problèmes restants et la prochaine étape.
- Actualiser les autres fichiers mémoire concernés.
- Exécuter :
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Cervo\DevMemory\scripts\DevMemory.ps1" -Mode Save -Name "fayl"

Au début de chaque nouvelle session, relire les six fichiers de mémoire centrale.

<!-- DEVMEMORY:END -->
