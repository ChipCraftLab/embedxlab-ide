import { Router } from 'express';
import { libraryManager } from '../services/PackageManager/LibraryManagerService';

const router = Router();

// GET /api/libraries/search — search library catalog (supports live online search)
router.get('/search', async (req, res) => {
  try {
    const query = req.query.q as string;
    const category = req.query.category as string;
    const architecture = req.query.architecture as string;

    const libraries = await libraryManager.searchLibraries(query, category, architecture);
    res.json({ libraries });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/libraries/project/:projectId/import-zip — import 3rd-party library from .ZIP archive
router.post('/project/:projectId/import-zip', async (req, res) => {
  try {
    const { zipBase64, originalFilename } = req.body;
    if (!zipBase64) {
      return res.status(400).json({ error: 'zipBase64 payload is required' });
    }
    const zipBuffer = Buffer.from(zipBase64, 'base64');
    const result = await libraryManager.importZipLibrary(req.params.projectId, zipBuffer, originalFilename);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/libraries/project/:projectId — get installed libraries for a project
router.get('/project/:projectId', async (req, res) => {
  try {
    const installed = await libraryManager.getProjectLibraries(req.params.projectId);
    res.json({ libraries: installed });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/libraries/project/:projectId/install — install library into project
router.post('/project/:projectId/install', async (req, res) => {
  try {
    const { name, version } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Library name is required' });
    }
    const result = await libraryManager.installLibrary(req.params.projectId, name, version);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/libraries/project/:projectId/:name — uninstall library from project
router.delete('/project/:projectId/:name', async (req, res) => {
  try {
    const result = await libraryManager.uninstallLibrary(req.params.projectId, req.params.name);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
