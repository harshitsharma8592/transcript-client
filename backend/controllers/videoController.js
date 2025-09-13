const Transcript = require('../models/transcript');

const getSummaryData = async (req, res) => {
  try {
    const transcripts = await Transcript.find();

    const totalVideos = transcripts.length;
    const sentimentCount = {};
    const channelCounts = {};
    const languages = new Set();

    transcripts.forEach(t => {
      sentimentCount[t.overallSentiment] = (sentimentCount[t.overallSentiment] || 0) + 1;
      channelCounts[t.channelName] = (channelCounts[t.channelName] || 0) + 1;
      if (t.language) languages.add(t.language);
    });

    res.json({
      totalVideos,
      sentimentCount,
      channelCounts,
      totalLanguages: languages.size,
      videos: transcripts, // Include full video data
      segments: transcripts.map(t => t.segments) // Include all segments
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getSummaryData };