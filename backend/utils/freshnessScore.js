const freshnessScore = (harvestDate) => {
  const harvest = new Date(harvestDate);
  const now = new Date();
  const diffMs = now.getTime() - harvest.getTime();
  const daysSinceHarvest = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const score = Math.max(0, 100 - daysSinceHarvest * 10);

  return Math.min(100, score);
};

module.exports = freshnessScore;
