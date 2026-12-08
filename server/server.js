const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const path = require("path");
require("dotenv").config();
const { getSupabase } = require("./db");
const { sendInstructorEmail } = require("./utils/mailer");

const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PATCH", "PUT", "DELETE"]
    }
});

io.on("connection", (socket) => {
    console.log("Socket connected:", socket.id);

    socket.on("join_department", (dept) => {
        if (dept) {
            const roomName = `dept_${dept.toLowerCase().trim()}`;
            socket.join(roomName);
            console.log(`Socket ${socket.id} joined ${roomName}`);
        }
    });

    socket.on("join_faculty", (facultyId) => {
        if (facultyId) {
            const roomName = `faculty_${facultyId}`;
            socket.join(roomName);
            console.log(`Socket ${socket.id} joined ${roomName}`);
        }
    });

    socket.on("disconnect", () => {
        console.log("Socket disconnected:", socket.id);
    });
});

app.use(cors());
app.use(express.json());

// The previous file at this URL was a source ZIP renamed to .apk. Never serve
// it as an Android installer: a real APK must be produced by the Expo build.
app.get("/downloads/CRMS-Faculty-App.apk", (req, res) => {
    res.status(410).json({ message: "This APK download was invalid and has been removed. Open the Faculty Portal, or publish a real Expo APK build." });
});
app.use("/downloads", express.static(path.join(__dirname, "../client/public/downloads")));

// Mobile App Download Routes
app.get("/api/download/apk", (req, res) => {
    res.status(410).json({ message: "This APK download was invalid and has been removed. Build a new APK with the Expo preview profile before publishing it." });
});

app.get("/api/download/source", (req, res) => {
    const zipPath = path.join(__dirname, "../client/public/downloads/CRMS-Faculty-App-Source.zip");
    res.download(zipPath, "CRMS-Faculty-App-Source.zip", (err) => {
        if (err && !res.headersSent) {
            res.status(404).json({ message: "Source ZIP archive not found." });
        }
    });
});

// ── Supabase helpers ────────────────────────────────────────────────────────

// Supabase returns rows keyed by `id`. The CRMS frontend reads `_id` (and, in a
// few places, `id`), so every outbound record carries both.
function clientRecord(record) {
    if (!record) return null;
    return { ...record, id: record.id, _id: record.id };
}

function clientRecords(records) {
    if (!Array.isArray(records)) return clientRecord(records);
    return records.map(clientRecord);
}

// Strip sensitive fields before sending records to the frontend.
function safeRecord(record) {
    if (!record) return null;
    const { passwordHash, ...rest } = record;
    return { ...rest, id: rest.id, _id: rest.id };
}

function safeRecords(records) {
    if (!Array.isArray(records)) return safeRecord(records);
    return records.map(safeRecord);
}

function throwSupabaseError(error, fallback) {
    console.error("Supabase error:", error);
    throw new Error(fallback || "Database operation failed.");
}

function hashPassword(password) {
    return new Promise((resolve, reject) => {
        crypto.scrypt(password, process.env.PASSWORD_PEPPER || "roomwise-development-pepper", 64, (error, derivedKey) => {
            if (error) reject(error);
            else resolve(derivedKey.toString("hex"));
        });
    });
}

async function passwordsMatch(password, passwordHash) {
    const hashedPassword = await hashPassword(password);
    const storedPassword = Buffer.from(passwordHash, "hex");
    const providedPassword = Buffer.from(hashedPassword, "hex");
    return storedPassword.length === providedPassword.length && crypto.timingSafeEqual(storedPassword, providedPassword);
}

function adminResponse(admin) {
    return {
        id: admin.id,
        name: admin.name,
        organizationName: admin.organizationName,
        email: admin.email,
        role: admin.role
    };
}

// ── Administrator routes ────────────────────────────────────────────────────

app.post("/api/admin/auth/register", async (req, res) => {
    try {
        const { name, organizationName, email, password } = req.body;
        if (!name || !organizationName || !email || !password) {
            return res.status(400).json({ message: "Complete all administrator account fields." });
        }
        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters." });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const { data: existing } = await getSupabase()
            .from("admins")
            .select("id")
            .eq("email", normalizedEmail)
            .single();
        if (existing) {
            return res.status(409).json({ message: "An administrator account already exists for this email." });
        }

        const { data: admin, error } = await getSupabase()
            .from("admins")
            .insert([{ name: name.trim(), organizationName: organizationName.trim(), email: normalizedEmail, passwordHash: await hashPassword(password) }])
            .select()
            .single();
        if (error) throwSupabaseError(error, "Unable to create the administrator account.");

        return res.status(201).json({ message: "Administrator account created.", admin: adminResponse(admin) });
    } catch (error) {
        console.error("Administrator registration error:", error);
        return res.status(500).json({ message: "Unable to create the administrator account." });
    }
});

app.post("/api/admin/auth/login", async (req, res) => {
    try {
        const normalizedEmail = req.body.email?.trim().toLowerCase();
        const { password } = req.body;
        if (!normalizedEmail || !password) {
            return res.status(400).json({ message: "Enter your administrator email and password." });
        }
        const { data: admin, error } = await getSupabase()
            .from("admins")
            .select("*")
            .eq("email", normalizedEmail)
            .single();
        if (error || !admin || !(await passwordsMatch(password, admin.passwordHash))) {
            return res.status(401).json({ message: "Invalid administrator email or password." });
        }
        return res.json({ message: "Administrator signed in.", admin: adminResponse(admin) });
    } catch (error) {
        console.error("Administrator login error:", error);
        return res.status(500).json({ message: "Unable to sign in right now." });
    }
});

// ── Staff auth routes ───────────────────────────────────────────────────────

app.post("/api/auth/register", async (req, res) => {
    try {
        const { accountType, organizationName, email, password } = req.body;

        if (!accountType || !organizationName || !email || !password) {
            return res.status(400).json({ message: "Complete all staff account fields." });
        }
        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters." });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const { data: existingStaff } = await getSupabase()
            .from("staffs")
            .select("id")
            .eq("email", normalizedEmail)
            .single();
        if (existingStaff) {
            return res.status(409).json({ message: "A staff account already exists for this email." });
        }

        const { data: staff, error } = await getSupabase()
            .from("staffs")
            .insert([{ accountType, organizationName, email: normalizedEmail, passwordHash: await hashPassword(password) }])
            .select()
            .single();
        if (error) throwSupabaseError(error, "Unable to create the staff account.");

        return res.status(201).json({
            message: "Staff account created successfully.",
            staff: { id: staff.id, accountType: staff.accountType, organizationName: staff.organizationName, email: staff.email }
        });
    } catch (error) {
        console.error("Staff registration error:", error);
        return res.status(500).json({ message: "Unable to create the staff account." });
    }
});

app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = email?.trim().toLowerCase();

        if (!normalizedEmail || !password) {
            return res.status(400).json({ message: "Enter your staff email and password." });
        }

        const { data: staff, error } = await getSupabase()
            .from("staffs")
            .select("*")
            .eq("email", normalizedEmail)
            .single();
        if (error || !staff || !(await passwordsMatch(password, staff.passwordHash))) {
            return res.status(401).json({ message: "Invalid staff email or password." });
        }

        return res.json({
            message: "Signed in successfully.",
            staff: { id: staff.id, accountType: staff.accountType, organizationName: staff.organizationName, email: staff.email }
        });
    } catch (error) {
        console.error("Staff login error:", error);
        return res.status(500).json({ message: "Unable to sign in right now." });
    }
});

// ── Calendar Event Routes ───────────────────────────────────────────────────

app.get("/api/events", async (req, res) => {
    try {
        const { data, error } = await getSupabase()
            .from("events")
            .select("*")
            .order("date", { ascending: true })
            .order("startTime", { ascending: true });
        if (error) throwSupabaseError(error, "Failed to fetch events.");
        return res.json(clientRecords(data));
    } catch (error) {
        console.error("Get events error:", error);
        return res.status(500).json({ message: "Failed to fetch events." });
    }
});

app.post("/api/events", async (req, res) => {
    try {
        const { data, error } = await getSupabase()
            .from("events")
            .insert([req.body])
            .select()
            .single();
        if (error) throwSupabaseError(error, "Failed to create event.");
        return res.status(201).json(clientRecord(data));
    } catch (error) {
        console.error("Create event error:", error);
        return res.status(400).json({ message: "Failed to create event." });
    }
});

app.put("/api/events/:id", async (req, res) => {
    try {
        const { data, error } = await getSupabase()
            .from("events")
            .update(req.body)
            .eq("id", req.params.id)
            .select()
            .single();
        if (error || !data) return res.status(404).json({ message: "Event not found." });
        return res.json(clientRecord(data));
    } catch (error) {
        console.error("Update event error:", error);
        return res.status(400).json({ message: "Failed to update event." });
    }
});

app.delete("/api/events/:id", async (req, res) => {
    try {
        const { data, error } = await getSupabase()
            .from("events")
            .delete()
            .eq("id", req.params.id)
            .select()
            .single();
        if (error || !data) return res.status(404).json({ message: "Event not found." });
        return res.json({ message: "Event deleted successfully." });
    } catch (error) {
        console.error("Delete event error:", error);
        return res.status(500).json({ message: "Failed to delete event." });
    }
});

// ── Faculty Routes ──────────────────────────────────────────────────────────

app.get("/api/faculty", async (req, res) => {
    try {
        const { data, error } = await getSupabase()
            .from("faculty")
            .select("*")
            .order("createdAt", { ascending: false });
        if (error) throwSupabaseError(error, "Failed to fetch faculty members.");
        return res.json(safeRecords(data));
    } catch (error) {
        console.error("Get faculty error:", error);
        return res.status(500).json({ message: "Failed to fetch faculty members." });
    }
});

app.post("/api/faculty/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = email?.trim().toLowerCase();

        if (!normalizedEmail || !password) {
            return res.status(400).json({ message: "Enter your faculty email and password." });
        }

        const { data: faculty, error } = await getSupabase()
            .from("faculty")
            .select("*")
            .eq("email", normalizedEmail)
            .single();
        if (error || !faculty) {
            return res.status(401).json({ message: "No faculty account found with this email." });
        }

        if (faculty.status === "Inactive") {
            return res.status(403).json({ message: "Your faculty account is currently inactive." });
        }

        if (faculty.passwordHash) {
            const isMatch = await passwordsMatch(password, faculty.passwordHash);
            if (!isMatch) {
                return res.status(401).json({ message: "Invalid email or password." });
            }
        } else {
            // First time login for existing faculty record — set initial password to what was provided
            const { error: updateError } = await getSupabase()
                .from("faculty")
                .update({ passwordHash: await hashPassword(password) })
                .eq("id", faculty.id);
            if (updateError) throwSupabaseError(updateError, "Unable to set initial password.");
        }

        return res.json({
            message: "Faculty signed in successfully.",
            faculty: clientRecord({
                ...faculty,
                passwordHash: undefined
            })
        });
    } catch (error) {
        console.error("Faculty login error:", error);
        return res.status(500).json({ message: "Unable to sign in: " + error.message });
    }
});

app.post("/api/faculty", async (req, res) => {
    try {
        const { name, email, department, role, assignedBuilding, assignedRoom, phone, status, password } = req.body;
        if (!name || !email) {
            return res.status(400).json({ message: "Faculty name and email are required." });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const { data: existing } = await getSupabase()
            .from("faculty")
            .select("id")
            .eq("email", normalizedEmail)
            .single();
        if (existing) {
            return res.status(409).json({ message: "A faculty member with this email already exists." });
        }

        const initialPassword = password || "faculty123";
        const passwordHash = await hashPassword(initialPassword);

        const { data: newFaculty, error } = await getSupabase()
            .from("faculty")
            .insert([{
                name: name.trim(),
                email: normalizedEmail,
                department: department || "Computer Science",
                role: role || "Professor",
                assignedBuilding: assignedBuilding || "Main Campus",
                assignedRoom: assignedRoom || "",
                phone: phone || "",
                status: status || "Active",
                passwordHash
            }])
            .select()
            .single();
        if (error) throwSupabaseError(error, "Failed to create faculty member.");

        return res.status(201).json(clientRecord({ ...newFaculty, passwordHash: undefined }));
    } catch (error) {
        console.error("Create faculty error:", error);
        return res.status(400).json({ message: "Failed to create faculty member: " + error.message });
    }
});

app.put("/api/faculty/:id", async (req, res) => {
    try {
        const updateData = { ...req.body };
        if (updateData.password) {
            updateData.passwordHash = await hashPassword(updateData.password);
            delete updateData.password;
        }
        const { data: updatedFaculty, error } = await getSupabase()
            .from("faculty")
            .update(updateData)
            .eq("id", req.params.id)
            .select()
            .single();
        if (error || !updatedFaculty) return res.status(404).json({ message: "Faculty member not found." });
        return res.json(clientRecord({ ...updatedFaculty, passwordHash: undefined }));
    } catch (error) {
        console.error("Update faculty error:", error);
        return res.status(400).json({ message: "Failed to update faculty member." });
    }
});

app.delete("/api/faculty/:id", async (req, res) => {
    try {
        const { data: deletedFaculty, error } = await getSupabase()
            .from("faculty")
            .delete()
            .eq("id", req.params.id)
            .select()
            .single();
        if (error || !deletedFaculty) return res.status(404).json({ message: "Faculty member not found." });
        return res.json({ message: "Faculty member deleted successfully." });
    } catch (error) {
        console.error("Delete faculty error:", error);
        return res.status(500).json({ message: "Failed to delete faculty member." });
    }
});

// ── Room Routes ─────────────────────────────────────────────────────────────

app.get("/api/rooms", async (req, res) => {
    try {
        const { data, error } = await getSupabase()
            .from("rooms")
            .select("*")
            .order("name", { ascending: true });
        if (error) throwSupabaseError(error, "Failed to fetch rooms.");
        return res.json(clientRecords(data));
    } catch (error) {
        console.error("Get rooms error:", error);
        return res.status(500).json({ message: "Failed to fetch rooms." });
    }
});

app.post("/api/rooms", async (req, res) => {
    try {
        const payload = Array.isArray(req.body) ? req.body : [req.body];
        const { data, error } = await getSupabase()
            .from("rooms")
            .insert(payload)
            .select();
        if (error) throwSupabaseError(error, "Failed to create room(s).");
        return res.status(201).json(clientRecords(data));
    } catch (error) {
        console.error("Create rooms error:", error);
        return res.status(400).json({ message: "Failed to create room(s)." });
    }
});

app.put("/api/rooms/:id", async (req, res) => {
    try {
        const { data: updatedRoom, error } = await getSupabase()
            .from("rooms")
            .update(req.body)
            .eq("id", req.params.id)
            .select()
            .single();
        if (error || !updatedRoom) return res.status(404).json({ message: "Room not found." });
        return res.json(clientRecord(updatedRoom));
    } catch (error) {
        console.error("Update room error:", error);
        return res.status(400).json({ message: "Failed to update room." });
    }
});

app.delete("/api/rooms/:id", async (req, res) => {
    try {
        const { data: deletedRoom, error } = await getSupabase()
            .from("rooms")
            .delete()
            .eq("id", req.params.id)
            .select()
            .single();
        if (error || !deletedRoom) return res.status(404).json({ message: "Room not found." });
        return res.json({ message: "Room deleted successfully." });
    } catch (error) {
        console.error("Delete room error:", error);
        return res.status(500).json({ message: "Failed to delete room." });
    }
});

// ── History Routes ──────────────────────────────────────────────────────────

app.get("/api/history", async (req, res) => {
    try {
        const { data, error } = await getSupabase()
            .from("history")
            .select("*")
            .order("createdAt", { ascending: false });
        if (error) throwSupabaseError(error, "Failed to fetch room history logs.");
        return res.json(clientRecords(data));
    } catch (error) {
        console.error("Get history error:", error);
        return res.status(500).json({ message: "Failed to fetch room history logs." });
    }
});

app.post("/api/history", async (req, res) => {
    try {
        const { data, error } = await getSupabase()
            .from("history")
            .insert([req.body])
            .select()
            .single();
        if (error) throwSupabaseError(error, "Failed to create history record.");
        return res.status(201).json(clientRecord(data));
    } catch (error) {
        console.error("Create history error:", error);
        return res.status(400).json({ message: "Failed to create history record." });
    }
});

// ── Email Messaging Route ───────────────────────────────────────────────────

app.post("/api/messages/send-email", async (req, res) => {
    try {
        const { to, instructorName, senderName, senderEmail, subject, message, room } = req.body;

        if (!to || !message) {
            return res.status(400).json({ message: "Recipient email and message text are required." });
        }

        const result = await sendInstructorEmail({
            to,
            instructorName,
            senderName,
            senderEmail,
            subject,
            message,
            room
        });

        return res.json({
            message: "Email sent to instructor successfully.",
            result
        });
    } catch (error) {
        console.error("Send email error:", error);
        return res.status(500).json({ message: "Failed to send email to instructor: " + error.message });
    }
});

// ── Department-Scoped Chat Routes (faculty see only their department's messages) ──
app.get("/api/messages/department/:department", async (req, res) => {
    try {
        const dept = decodeURIComponent(req.params.department);
        const { data: facultyInDept, error: facultyError } = await getSupabase()
            .from("faculty")
            .select("id")
            .ilike("department", dept);
        if (facultyError) throwSupabaseError(facultyError, "Failed to fetch faculty members.");

        const facultyIds = (facultyInDept || []).map((f) => f.id);

        const filters = [`department.ilike.${dept}`];
        if (facultyIds.length) {
            filters.push(`facultyId.in.(${facultyIds.join(",")})`);
        }

        const { data: messages, error } = await getSupabase()
            .from("messages")
            .select("*")
            .or(filters.join(","))
            .order("createdAt", { ascending: true });
        if (error) throwSupabaseError(error, "Failed to fetch department messages.");
        return res.json(clientRecords(data));
    } catch (error) {
        console.error("Fetch dept messages error:", error);
        return res.status(500).json({ message: "Failed to fetch department messages: " + error.message });
    }
});

app.post("/api/messages/department/:department", async (req, res) => {
    try {
        const dept = decodeURIComponent(req.params.department);
        const { facultyId, sender, senderName, senderEmail, text, room } = req.body;

        if (!text || !sender) {
            return res.status(400).json({ message: "Sender and text are required." });
        }

        let assignedFacultyId = facultyId || "";
        if (!assignedFacultyId && senderEmail) {
            const { data: fac } = await getSupabase()
                .from("faculty")
                .select("id")
                .eq("email", senderEmail.trim().toLowerCase())
                .single();
            if (fac) assignedFacultyId = fac.id;
        }

        const { data: newMsg, error } = await getSupabase()
            .from("messages")
            .insert([{
                facultyId: assignedFacultyId,
                department: dept,
                sender,
                senderName: senderName || (sender === "admin" ? "Campus Administrator" : "Faculty Member"),
                senderEmail: senderEmail || "",
                text,
                room: room || "",
                emailDispatched: false,
                readByAdmin: sender === "admin",
                readByFaculty: sender === "faculty"
            }])
            .select()
            .single();
        if (error) throwSupabaseError(error, "Failed to create message.");

        const roomName = `dept_${dept.toLowerCase().trim()}`;
        io.to(roomName).emit("new_message", newMsg);
        if (assignedFacultyId) {
            io.to(`faculty_${assignedFacultyId}`).emit("new_message", newMsg);
        }
        io.emit("new_message", newMsg);

        return res.status(201).json(clientRecord(newMsg));
    } catch (error) {
        console.error("Create dept message error:", error);
        return res.status(500).json({ message: "Failed to create message: " + error.message });
    }
});

app.patch("/api/messages/department/:department/read", async (req, res) => {
    try {
        const dept = decodeURIComponent(req.params.department);
        const { reader } = req.body;
        const update = reader === "faculty" ? { readByFaculty: true } : { readByAdmin: true };
        const { error } = await getSupabase()
            .from("messages")
            .update(update)
            .ilike("department", dept);
        if (error) throwSupabaseError(error, "Failed to mark messages as read.");
        return res.json({ success: true });
    } catch (error) {
        console.error("Mark dept read error:", error);
        return res.status(500).json({ message: "Failed to mark messages as read" });
    }
});

// ── Two-Way Messages Route between Admin & Faculty ──────────────────────────

app.get("/api/messages/faculty/:facultyId", async (req, res) => {
    try {
        const { facultyId } = req.params;
        let dept = "";
        if (facultyId) {
            const { data: faculty } = await getSupabase()
                .from("faculty")
                .select("department")
                .eq("id", facultyId)
                .single();
            if (faculty) dept = faculty.department;
        }

        const conditions = [`facultyId.eq.${facultyId}`];
        if (dept) {
            conditions.push(`department.ilike.${dept}`);
        }

        const { data: messages, error } = await getSupabase()
            .from("messages")
            .select("*")
            .or(conditions.join(","))
            .order("createdAt", { ascending: true });
        if (error) throwSupabaseError(error, "Failed to fetch messages.");
        return res.json(clientRecords(data));
    } catch (error) {
        console.error("Fetch messages error:", error);
        return res.status(500).json({ message: "Failed to fetch messages: " + error.message });
    }
});

app.post("/api/messages/faculty/:facultyId", async (req, res) => {
    try {
        const { facultyId } = req.params;
        const { sender, senderName, senderEmail, text, room, shouldSendEmail } = req.body;

        if (!text || !sender) {
            return res.status(400).json({ message: "Sender and text are required." });
        }

        let deptName = req.body.department || "";
        let targetEmail = req.body.emailRecipient;
        let targetName = req.body.recipientName || "Instructor";

        if (facultyId) {
            const { data: faculty } = await getSupabase()
                .from("faculty")
                .select("department,email,name")
                .eq("id", facultyId)
                .single();
            if (faculty) {
                if (!deptName) deptName = faculty.department;
                if (!targetEmail) targetEmail = faculty.email;
                if (!targetName || targetName === "Instructor") targetName = faculty.name;
            }
        }

        let emailDispatched = false;
        let emailRecipient = "";
        let emailPreviewUrl = "";

        // If admin sent message and requested email dispatch
        if (sender === "admin" && shouldSendEmail !== false) {
            if (targetEmail) {
                try {
                    const mailRes = await sendInstructorEmail({
                        to: targetEmail,
                        instructorName: targetName,
                        senderName: senderName || "Campus Administrator",
                        senderEmail: senderEmail || "admin@crms.local",
                        subject: `[CRMS] New message from Campus Staff regarding ${room || "Campus Facility"}`,
                        message: text,
                        room
                    });
                    emailDispatched = true;
                    emailRecipient = targetEmail;
                    emailPreviewUrl = mailRes.previewUrl || "";
                } catch (emailErr) {
                    console.error("Email dispatch in message post failed:", emailErr.message);
                }
            }
        }

        const { data: newMsg, error } = await getSupabase()
            .from("messages")
            .insert([{
                facultyId,
                department: deptName || "Computer Science",
                sender,
                senderName: senderName || (sender === "admin" ? "Campus Administrator" : "Faculty Member"),
                senderEmail: senderEmail || "",
                text,
                room: room || "",
                emailDispatched,
                emailRecipient,
                emailPreviewUrl,
                readByAdmin: sender === "admin",
                readByFaculty: sender === "faculty"
            }])
            .select()
            .single();
        if (error) throwSupabaseError(error, "Failed to create message.");

        io.to(`faculty_${facultyId}`).emit("new_message", newMsg);
        if (newMsg.department) {
            io.to(`dept_${newMsg.department.toLowerCase().trim()}`).emit("new_message", newMsg);
        }
        io.emit("new_message", newMsg);

        return res.status(201).json(clientRecord(newMsg));
    } catch (error) {
        console.error("Create message error:", error);
        return res.status(500).json({ message: "Failed to create message: " + error.message });
    }
});

app.patch("/api/messages/faculty/:facultyId/read", async (req, res) => {
    try {
        const { facultyId } = req.params;
        const { reader } = req.body; // 'admin' or 'faculty'

        const update = reader === "faculty" ? { readByFaculty: true } : { readByAdmin: true };
        const { error } = await getSupabase()
            .from("messages")
            .update(update)
            .eq("facultyId", facultyId);
        if (error) throwSupabaseError(error, "Failed to mark messages as read.");
        return res.json({ success: true });
    } catch (error) {
        console.error("Mark read error:", error);
        return res.status(500).json({ message: "Failed to mark messages as read" });
    }
});

app.get("/", (req, res) => {
    res.json({
        message: "Supabase backend is running!"
    });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT} with Socket.io real-time engine`);
});
