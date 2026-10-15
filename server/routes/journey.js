const express = require('express');
const db      = require('../db');
const { requireAuth } = require('../middleware/auth');
const Catalog = require('../../public/js/catalog');

const router = express.Router();

function completedNodeIds(userId) {
  return new Set(
    db.all(
      `SELECT DISTINCT node_id FROM game_results
       WHERE user_id = ? AND play_mode = 'journey' AND node_id IS NOT NULL`,
      [userId]
    ).map(r => r.node_id).filter(Boolean)
  );
}

function nodeStatus(node, done) {
  if (node.coming) return 'locked';
  if (done.has(node.id)) return 'completed';
  const reqs = node.requires || [];
  if (reqs.every(id => done.has(id))) return 'unlocked';
  return 'locked';
}

function lastJourneyNode(userId, allowedIds) {
  const allow = new Set(allowedIds);
  const rows = db.all(
    `SELECT node_id FROM game_results
     WHERE user_id = ? AND play_mode = 'journey' AND node_id IS NOT NULL
     ORDER BY completed_at DESC, id DESC`,
    [userId]
  );
  const hit = rows.find(r => allow.has(r.node_id));
  return hit ? hit.node_id : null;
}

function lastAnyJourneyNode(userId) {
  const row = db.get(
    `SELECT node_id FROM game_results
     WHERE user_id = ? AND play_mode = 'journey' AND node_id IS NOT NULL
     ORDER BY completed_at DESC, id DESC
     LIMIT 1`,
    [userId]
  );
  return row ? row.node_id : null;
}

function buildingForNode(nodeId) {
  if (!nodeId) return 'market';
  if (nodeId === 'mkt-truthtable') return 'web';
  const areas = Catalog.JOURNEY.areas;
  if (areas.chromatica && areas.chromatica.nodes.some(n => n.id === nodeId)) return 'color-gate';
  const buildings = Catalog.JOURNEY.buildings;
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (!b.areaId || !areas[b.areaId]) continue;
    if (areas[b.areaId].nodes.some(n => n.id === nodeId)) return b.id;
  }
  return 'market';
}

function decorateNodes(rawNodes, done, bestByNode) {
  return rawNodes.map(node => {
    const concept = Catalog.conceptById(node.conceptId);
    const best = bestByNode[node.id];
    return {
      ...node,
      concept,
      status: nodeStatus(node, done),
      bestStars: best ? best.best_stars : 0,
      attempts:  best ? best.attempts   : 0,
    };
  });
}

function areaPayload(area, done, bestByNode, lastId) {
  const nodes = decorateNodes(area.nodes, done, bestByNode);
  const track = nodes.filter(n => !n.side && !n.coming);
  const completedCount = track.filter(n => n.status === 'completed').length;
  const last = lastId && nodes.find(n => n.id === lastId);
  const current = last
    || nodes.find(n => n.status === 'unlocked' && !n.side && !n.coming)
    || nodes.find(n => n.status === 'unlocked')
    || nodes[0];
  return {
    id: area.id,
    name: area.name,
    blurb: area.blurb,
    mapClass: area.mapClass,
    nodes,
    completedCount,
    totalCount: track.length,
    currentNodeId: current ? current.id : null,
  };
}

router.get('/', requireAuth, (req, res) => {
  try {
    const done = completedNodeIds(req.userId);
    const bestByNode = {};
    db.all(
      `SELECT node_id, MAX(stars) AS best_stars, COUNT(*) AS attempts
       FROM game_results
       WHERE user_id = ? AND play_mode = 'journey' AND node_id IS NOT NULL
       GROUP BY node_id`,
      [req.userId]
    ).forEach(r => { bestByNode[r.node_id] = r; });

    const areas = {};
    Object.keys(Catalog.JOURNEY.areas).forEach(key => {
      const raw = Catalog.JOURNEY.areas[key];
      const lastId = lastJourneyNode(req.userId, raw.nodes.map(n => n.id));
      areas[key] = areaPayload(raw, done, bestByNode, lastId);
    });

    const buildings = Catalog.JOURNEY.buildings.map(b => {
      if (b.coming) {
        const a = b.areaId && areas[b.areaId];
        return {
          ...b,
          status: 'coming',
          completedCount: 0,
          totalCount: a ? a.nodes.length : 0,
        };
      }
      if (b.locked) {
        return { ...b, status: 'locked', completedCount: 0, totalCount: 0 };
      }
      if (b.requiresNode && !done.has(b.requiresNode)) {
        return { ...b, status: 'locked', completedCount: 0, totalCount: 0 };
      }
      if (b.areaId && areas[b.areaId]) {
        const a = areas[b.areaId];
        const status = a.completedCount === a.totalCount && a.totalCount > 0
          ? 'completed'
          : 'unlocked';
        return {
          ...b,
          status,
          completedCount: a.completedCount,
          totalCount: a.totalCount,
        };
      }
      return { ...b, status: 'unlocked', completedCount: 0, totalCount: 0 };
    });

    const lastBuilding = buildingForNode(lastAnyJourneyNode(req.userId));
    const currentBuilding = buildings.find(b => b.id === lastBuilding && b.status !== 'locked')
      || buildings.find(b => b.status === 'unlocked' && b.id === 'market')
      || buildings.find(b => b.status === 'unlocked')
      || buildings[0];

    res.json({
      village: {
        id: Catalog.JOURNEY.id,
        name: Catalog.JOURNEY.name,
        blurb: Catalog.JOURNEY.blurb,
        buildings,
        currentBuildingId: currentBuilding ? currentBuilding.id : 'market',
      },
      areas,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
