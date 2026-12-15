import { pool, type Db } from "../config/db.js";
import type { TeamRole } from "../domain/permissions.js";

export type Team = {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  memberCount: number;
  openTaskCount: number;
  myRole: TeamRole | null;
};

export type Member = {
  userId: string;
  displayName: string;
  role: TeamRole;
  joinedAt: string;
};

const TEAM_SELECT = `
  SELECT t.id, t.name, t.description, t.created_at AS "createdAt",
         (SELECT count(*) FROM team_members m WHERE m.team_id = t.id) AS "memberCount",
         (SELECT count(*) FROM tasks k WHERE k.team_id = t.id AND k.status <> 'done') AS "openTaskCount",
         (SELECT m.role FROM team_members m WHERE m.team_id = t.id AND m.user_id = $1) AS "myRole"
  FROM teams t`;

/** The only place with SQL for teams and team members. */
export const teamRepository = {
  /** Teams the user belongs to (or all teams when `all` is true, for platform admins). */
  async listForUser(userId: string, all: boolean, db: Db = pool): Promise<Team[]> {
    const where = all
      ? ""
      : "WHERE EXISTS (SELECT 1 FROM team_members m WHERE m.team_id = t.id AND m.user_id = $1)";
    const { rows } = await db.query<Team>(`${TEAM_SELECT} ${where} ORDER BY t.name`, [userId]);
    return rows;
  },

  async findById(teamId: string, userId: string, db: Db = pool): Promise<Team | null> {
    const { rows } = await db.query<Team>(`${TEAM_SELECT} WHERE t.id = $2`, [userId, teamId]);
    return rows[0] ?? null;
  },

  async exists(teamId: string, db: Db = pool): Promise<boolean> {
    const { rows } = await db.query(`SELECT 1 FROM teams WHERE id = $1`, [teamId]);
    return rows.length > 0;
  },

  async existsByName(name: string, db: Db = pool): Promise<boolean> {
    const { rows } = await db.query(`SELECT 1 FROM teams WHERE lower(name) = lower($1)`, [name]);
    return rows.length > 0;
  },

  async create(
    input: { name: string; description: string; createdBy: string },
    db: Db = pool,
  ): Promise<{ id: string }> {
    const { rows } = await db.query<{ id: string }>(
      `INSERT INTO teams (name, description, created_by) VALUES ($1, $2, $3) RETURNING id`,
      [input.name, input.description, input.createdBy],
    );
    return rows[0]!;
  },

  async update(
    teamId: string,
    input: { name?: string; description?: string },
    db: Db = pool,
  ): Promise<boolean> {
    const result = await db.query(
      `UPDATE teams SET name = COALESCE($2, name), description = COALESCE($3, description)
       WHERE id = $1`,
      [teamId, input.name ?? null, input.description ?? null],
    );
    return (result.rowCount ?? 0) > 0;
  },

  async remove(teamId: string, db: Db = pool): Promise<boolean> {
    const result = await db.query(`DELETE FROM teams WHERE id = $1`, [teamId]);
    return (result.rowCount ?? 0) > 0;
  },

  // ---- members -------------------------------------------------------------

  async getMemberRole(teamId: string, userId: string, db: Db = pool): Promise<TeamRole | null> {
    const { rows } = await db.query<{ role: TeamRole }>(
      `SELECT role FROM team_members WHERE team_id = $1 AND user_id = $2`,
      [teamId, userId],
    );
    return rows[0]?.role ?? null;
  },

  async listMembers(teamId: string, db: Db = pool): Promise<Member[]> {
    const { rows } = await db.query<Member>(
      `SELECT user_id AS "userId", display_name AS "displayName", role, joined_at AS "joinedAt"
       FROM team_members WHERE team_id = $1
       ORDER BY CASE role WHEN 'admin' THEN 1 WHEN 'scrum_master' THEN 2 WHEN 'member' THEN 3 ELSE 4 END,
                display_name`,
      [teamId],
    );
    return rows;
  },

  /** Insert or update (role / name) a member. */
  async upsertMember(
    input: { teamId: string; userId: string; displayName: string; role: TeamRole },
    db: Db = pool,
  ): Promise<void> {
    await db.query(
      `INSERT INTO team_members (team_id, user_id, display_name, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (team_id, user_id)
       DO UPDATE SET role = EXCLUDED.role, display_name = EXCLUDED.display_name`,
      [input.teamId, input.userId, input.displayName, input.role],
    );
  },

  async setMemberRole(teamId: string, userId: string, role: TeamRole, db: Db = pool) {
    const result = await db.query(
      `UPDATE team_members SET role = $3 WHERE team_id = $1 AND user_id = $2`,
      [teamId, userId, role],
    );
    return (result.rowCount ?? 0) > 0;
  },

  async removeMember(teamId: string, userId: string, db: Db = pool): Promise<boolean> {
    const result = await db.query(
      `DELETE FROM team_members WHERE team_id = $1 AND user_id = $2`,
      [teamId, userId],
    );
    return (result.rowCount ?? 0) > 0;
  },

  async countAdmins(teamId: string, db: Db = pool): Promise<number> {
    const { rows } = await db.query<{ count: number }>(
      `SELECT count(*) AS count FROM team_members WHERE team_id = $1 AND role = 'admin'`,
      [teamId],
    );
    return rows[0]?.count ?? 0;
  },
};
