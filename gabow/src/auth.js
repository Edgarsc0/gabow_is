import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        try {
          // Conectar con el backend en Django para registrar el usuario
          const API_URL = process.env.API_URL || "http://localhost:9000";
          const res = await fetch(`${API_URL}/api/accounts/google-login/`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email: user.email,
              name: user.name,
              image: user.image,
              google_id: account.providerAccountId,
            }),
          });
          if (res.ok) {
            return true;
          } else {
            console.error("Failed to register user in backend");
            return false;
          }
        } catch (error) {
          console.error("Error connecting to backend:", error);
          return false;
        }
      }
      return true;
    },
    async jwt({ token }) {
      const adminEmails = (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim());
      token.isAdmin = adminEmails.includes(token.email);
      return token;
    },
    async session({ session, token }) {
      session.user.isAdmin = token.isAdmin ?? false;
      return session;
    },
  },
});
