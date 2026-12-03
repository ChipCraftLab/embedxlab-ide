import { Router } from 'express';
import { boardManager } from '../services/PackageManager/BoardManagerService';

const router = Router();

// GET /api/boards/index — list all platform cores & install status
router.get('/index', async (req, res) => {
  try {
    const query = req.query.q as string;
    const platforms = await boardManager.loadPlatforms(query);
    res.json({ platforms });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/boards/import-zip — import 3rd-party core platform from .ZIP archive
router.post('/import-zip', async (req, res) => {
  try {
    const { zipBase64, originalFilename } = req.body;
    if (!zipBase64) {
      return res.status(400).json({ error: 'zipBase64 payload is required' });
    }
    const zipBuffer = Buffer.from(zipBase64, 'base64');
    const result = await boardManager.importZipPlatform(zipBuffer, originalFilename);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/boards/install — install/update core platform
router.post('/install', async (req, res) => {
  try {
    const { id, version } = req.body;
    if (!id) {
      return res.status(400).json({ error: 'Platform id is required' });
    }
    const platform = await boardManager.installPlatform(id, version);
    res.json({ success: true, platform });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/boards/:id — uninstall core platform
router.delete('/:id', async (req, res) => {
  try {
    const platform = await boardManager.uninstallPlatform(req.params.id);
    res.json({ success: true, platform });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
