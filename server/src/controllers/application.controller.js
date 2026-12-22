import mongoose from 'mongoose';
import Application, { STATUSES } from '../models/Application.js';
import ApiError from '../utils/ApiError.js';

function baseStats() {
  return { total: 0, Applied: 0, Interview: 0, Offer: 0, Rejected: 0, Withdrawn: 0 };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function ensureValidId(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Application not found');
}

export async function listApplications(req, res) {
  const { status, search, sort } = req.query;
  const filter = { user: req.user.id };

  if (status && STATUSES.includes(status)) filter.status = status;
  if (search) {
    const pattern = new RegExp(escapeRegex(String(search).slice(0, 100)), 'i');
    filter.$or = [{ company: pattern }, { role: pattern }];
  }

  const sortOptions = {
    newest: { appliedDate: -1 },
    oldest: { appliedDate: 1 },
    company: { company: 1 },
    updated: { updatedAt: -1 },
  };

  const applications = await Application.find(filter).sort(sortOptions[sort] || sortOptions.newest);
  res.json({ applications });
}

export async function getStats(req, res) {
  const rows = await Application.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(req.user.id) } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const stats = baseStats();
  for (const row of rows) {
    stats[row._id] = row.count;
    stats.total += row.count;
  }
  res.json({ stats });
}

export async function createApplication(req, res) {
  const application = await Application.create({ ...req.body, user: req.user.id });
  res.status(201).json({ application });
}

export async function getApplication(req, res) {
  ensureValidId(req.params.id);
  const application = await Application.findOne({ _id: req.params.id, user: req.user.id });
  if (!application) throw new ApiError(404, 'Application not found');
  res.json({ application });
}

export async function updateApplication(req, res) {
  ensureValidId(req.params.id);
  const application = await Application.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!application) throw new ApiError(404, 'Application not found');
  res.json({ application });
}

export async function deleteApplication(req, res) {
  ensureValidId(req.params.id);
  const application = await Application.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!application) throw new ApiError(404, 'Application not found');
  res.status(204).end();
}
