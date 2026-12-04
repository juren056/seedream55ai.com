import assert from 'node:assert/strict';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';

// Isolated test keys only. Production token validation is never overridden.
export async function googleFixture() {
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const jwk = {
    ...(await exportJWK(publicKey)),
    kid: 'five-rules-fixture',
    alg: 'RS256',
  };
  let profile;
  async function token(
    email,
    sub = email,
    verified = true,
    audience = 'fixture-google'
  ) {
    return new SignJWT({
      email,
      email_verified: verified,
      name: 'Google fixture',
    })
      .setProtectedHeader({ alg: 'RS256', kid: jwk.kid })
      .setIssuer('https://accounts.google.com')
      .setAudience(audience)
      .setSubject(sub)
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(privateKey);
  }
  return {
    token,
    setProfile(value) {
      profile = value;
    },
    async outbound(request) {
      if (request.url === 'https://www.googleapis.com/oauth2/v3/certs')
        return Response.json({ keys: [jwk] });
      if (request.url === 'https://oauth2.googleapis.com/token') {
        assert(profile, 'OAuth profile must be explicitly selected by fixture');
        return Response.json({
          access_token: 'fixture-token',
          token_type: 'Bearer',
          expires_in: 3600,
          id_token: await token(
            profile.email,
            profile.sub,
            profile.verified ?? true
          ),
        });
      }
      return null;
    },
  };
}

export async function verifyGoogleAutoLink({
  d1,
  client,
  codes,
  google,
  base,
}) {
  const password = 'Fixture-Google-Password-2026!';
  async function snapshot(id) {
    return JSON.stringify(
      (
        await d1
          .prepare('SELECT * FROM credit WHERE user_id=? ORDER BY id')
          .bind(id)
          .all()
      ).results
    );
  }
  async function oauth(
    call,
    email,
    sub = email,
    endpoint = 'sign-in/social',
    verified = true
  ) {
    google.setProfile({ email, sub, verified });
    const start = await call(endpoint, {
      provider: 'google',
      callbackURL: base + '/settings/profile',
      errorCallbackURL: base + '/sign-in',
    });
    assert.equal(start.status, 200, await start.clone().text());
    const url = new URL((await start.json()).url);
    assert(url.searchParams.get('code_challenge'));
    const callback = await call(
      'callback/google?code=fixture&state=' +
        encodeURIComponent(url.searchParams.get('state'))
    );
    assert.equal(callback.status, 302);
    return new URL(callback.headers.get('location'));
  }
  for (const method of ['oauth', 'one-tap']) {
    const email = `verified-${method}@gmail.com`;
    const signup = client();
    const created = await signup('sign-up/email', {
      email,
      password,
      name: 'Verified Gmail fixture',
    });
    assert.equal(created.status, 200);
    const id = (await created.json()).user.id;
    assert.equal(await (await signup('get-session')).json(), null);
    assert.equal(
      (
        await signup('email-otp/send-verification-otp', {
          email,
          type: 'email-verification',
        })
      ).status,
      200
    );
    assert.equal(
      (await signup('email-otp/verify-email', { email, otp: codes[email] }))
        .status,
      200
    );
    const before = await snapshot(id);
    const login = client();
    if (method === 'oauth')
      assert.equal((await oauth(login, email)).searchParams.get('error'), null);
    else {
      const response = await login('one-tap/callback', {
        idToken: await google.token(email),
      });
      assert.equal(response.status, 200, await response.clone().text());
      assert.equal((await response.json()).user.id, id);
    }
    assert.equal((await (await login('get-session')).json()).user.id, id);
    // Both entrances must return the same user after automatic linking.
    const repeated = client();
    assert.equal(
      (
        await repeated('one-tap/callback', {
          idToken: await google.token(email),
        })
      ).status,
      200
    );
    assert.equal((await (await repeated('get-session')).json()).user.id, id);
    assert.equal(
      (await oauth(client(), email)).searchParams.get('error'),
      null
    );
    assert.equal(
      (
        await d1
          .prepare('SELECT count(*) n FROM user WHERE email=?')
          .bind(email)
          .first()
      ).n,
      1
    );
    assert.equal(
      (
        await d1
          .prepare(
            "SELECT count(*) n FROM account WHERE user_id=? AND provider_id='google'"
          )
          .bind(id)
          .first()
      ).n,
      1
    );
    assert.equal(
      await snapshot(id),
      before,
      'Linking must not alter or add credits'
    );
    const pw = client();
    assert.equal((await pw('sign-in/email', { email, password })).status, 200);
    assert.equal((await (await pw('get-session')).json()).user.id, id);
  }
  // Email-OTP-only registration is equally eligible once verified.
  const otp = client(),
    email = 'otp-only@gmail.com';
  assert.equal(
    (await otp('email-otp/send-verification-otp', { email, type: 'sign-in' }))
      .status,
    200
  );
  const registration = await otp('sign-in/email-otp', {
    email,
    otp: codes[email],
  });
  assert.equal(registration.status, 200);
  const otpId = (await registration.json()).user.id;
  const linked = await client()('one-tap/callback', {
    idToken: await google.token(email),
  });
  assert.equal(linked.status, 200);
  assert.equal((await linked.json()).user.id, otpId);

  for (const method of ['oauth', 'one-tap']) {
    const email = `new-google-${method}@gmail.com`,
      login = client();
    if (method === 'oauth')
      assert.equal((await oauth(login, email)).searchParams.get('error'), null);
    else
      assert.equal(
        (
          await login('one-tap/callback', {
            idToken: await google.token(email),
          })
        ).status,
        200
      );
    const user = (await (await login('get-session')).json()).user;
    assert.equal(user.email, email);
    assert.equal(user.emailVerified, true);
    const grants = (
      await d1
        .prepare('SELECT credits,transaction_scene FROM credit WHERE user_id=?')
        .bind(user.id)
        .all()
    ).results;
    assert.equal(
      grants.reduce((total, row) => total + row.credits, 0),
      100
    );
    assert.equal(
      grants.length,
      1,
      'Only original signup reward, no retired Google reward'
    );
    const repeated = await client()('one-tap/callback', {
      idToken: await google.token(email),
    });
    assert.equal((await repeated.json()).user.id, user.id);
  }

  // Unverified existing users cannot be taken over by matching email alone.
  for (const email of [
    'legacy-unverified@example.test',
    'recent-unverified@example.test',
  ]) {
    const login = client();
    assert.equal(
      (await oauth(login, email)).searchParams.get('error'),
      'account_not_linked'
    );
    assert.equal(
      (await login('one-tap/callback', { idToken: await google.token(email) }))
        .status,
      401
    );
    assert.equal(await (await login('get-session')).json(), null);
  }
  // Reject an unverified provider email, invalid audience and invalid signature.
  const unverifiedProvider = await client()('one-tap/callback', {
    idToken: await google.token(
      'desktop@example.test',
      'unverified-provider',
      false
    ),
  });
  assert.equal(unverifiedProvider.status, 401);
  assert.equal(
    (
      await oauth(
        client(),
        'mobile@example.test',
        'unverified-oauth',
        'sign-in/social',
        false
      )
    ).searchParams.get('error'),
    'account_not_linked'
  );
  assert.equal(
    (
      await client()('one-tap/callback', {
        idToken: await google.token(email, email, true, 'wrong-audience'),
      })
    ).status,
    400
  );
  assert.equal(
    (await client()('one-tap/callback', { idToken: 'forged-token' })).status,
    400
  );

  // Legacy password confirmation still permits explicit same-email linking.
  const legacy = client();
  assert.equal(
    (
      await legacy('sign-in/email', {
        email: 'legacy-unverified@example.test',
        password: 'Fixture-Password-2026!',
      })
    ).status,
    200
  );
  assert.equal(
    (
      await oauth(
        legacy,
        'legacy-unverified@example.test',
        'legacy-google',
        'link-social'
      )
    ).searchParams.get('error'),
    null
  );
  assert.equal(
    (await (await legacy('get-session')).json()).user.id,
    'legacy-unverified'
  );
  assert.equal(
    (
      await oauth(
        legacy,
        'different@example.test',
        'different-google',
        'link-social'
      )
    ).searchParams.get('error'),
    "email_doesn't_match"
  );
  assert.equal(
    (
      await oauth(
        legacy,
        'legacy-unverified@example.test',
        'google-existing',
        'link-social'
      )
    ).searchParams.get('error'),
    'account_already_linked_to_different_user'
  );

  // A banned user's provider login must never create a usable session.
  const banned = client();
  const denied = await banned('one-tap/callback', {
    idToken: await google.token('blocked@example.test'),
  });
  assert.notEqual(denied.status, 200);
  assert.equal(await (await banned('get-session')).json(), null);
  console.log(
    'PASS: five-rule Worker Google OAuth/One Tap auto-link; signed tokens; same user and credit ledger; OTP-only link; legacy recovery; mismatch/conflict; unverified/token/banned rejection. External providers mocked.'
  );
}
