import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.comment.deleteMany();
  await prisma.signOff.deleteMany();
  await prisma.teamAssignment.deleteMany();
  await prisma.actionItem.deleteMany();
  await prisma.timelineEvent.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.user.deleteMany();

  const [maya, priya, devon, marcus, liam] = await Promise.all([
    prisma.user.create({
      data: {
        name: "Maya Lin",
        email: "maya.lin@acme.dev",
        role: "Incident Manager",
        avatarColor: "#1d4ed8",
      },
    }),
    prisma.user.create({
      data: {
        name: "Priya Nair",
        email: "priya.nair@acme.dev",
        role: "Network",
        avatarColor: "#0284c7",
      },
    }),
    prisma.user.create({
      data: {
        name: "Devon Brooks",
        email: "devon.brooks@acme.dev",
        role: "Database",
        avatarColor: "#059669",
      },
    }),
    prisma.user.create({
      data: {
        name: "Marcus Chen",
        email: "marcus.chen@acme.dev",
        role: "Cloud Infrastructure",
        avatarColor: "#0d9488",
      },
    }),
    prisma.user.create({
      data: {
        name: "Liam Ortiz",
        email: "liam.ortiz@acme.dev",
        role: "Support",
        avatarColor: "#2563eb",
      },
    }),
  ]);

  const now = new Date();
  const daysFromNow = (days: number) =>
    new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  // 1. Flagship Scenario: Network Partition Causing Database & Cloud Environment Connection Loss
  const incNet = await prisma.incident.create({
    data: {
      incidentKey: "PIR-2026-004",
      title:
        "Core Network Transit Flap Causing Database & Cloud VPC Connection Loss",
      status: "IN_REVIEW",
      severity: "SEV-1",
      rootCauseCategory: "Networking",
      affectedServices: JSON.stringify([
        "core-transit-gateway",
        "postgres-primary",
        "cloud-vpc-east",
        "checkout-api",
      ]),
      templateType: "INFRASTRUCTURE",
      occurredAt: daysFromNow(-1),
      detectedAt: new Date(daysFromNow(-1).getTime() + 3 * 60 * 1000),
      resolvedAt: new Date(daysFromNow(-1).getTime() + 47 * 60 * 1000),
      leadId: maya.id,
      incidentManagerId: maya.id,
      submittedForReviewAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      managerReviewNotes:
        "Network and Database teams have submitted their end-of-incident findings. Awaiting Cloud Infrastructure VPC route confirmation before final sign-off.",
      executiveSummary:
        "A core BGP peering flap on the primary Transit Gateway severed east-west connectivity between application workloads in cloud-vpc-east and the managed database subnet for 44 minutes.",
      userImpact:
        "API requests requiring database reads/writes timed out across us-east-1. Background jobs queued safely; zero data corruption occurred.",
      detectionMethod:
        "Synthetic DB health probes and CloudWatch Transit Gateway packet-drop alarms fired within 3 minutes.",
      primaryRootCause:
        "Automated spine firmware change triggered BGP hold-timer expiry on redundant link A while link B carried stale asymmetric route tables.",
      contributingFactors:
        "- Database connection pools waited 60s on dead TCP sockets before failing fast\n- Cloud VPC fallback route pointed to a decommissioned NAT attachment",
      fiveWhys: JSON.stringify([
        {
          level: 1,
          question:
            "Why did application pods lose connection to both the database and cloud services?",
          answer:
            "All east-west packets across cloud-vpc-east were dropped at the core transit attachment.",
        },
        {
          level: 2,
          question: "Why didn't traffic fail over to the secondary transit link?",
          answer:
            "Link B still advertised a stale route entry pointing to an inactive NAT attachment.",
        },
        {
          level: 3,
          question: "Why did database pools stay wedged after network recovery?",
          answer:
            "TCP keepalives were disabled on RDS Proxy, leaving half-open connections pinned for 12 minutes post-restore.",
        },
      ]),
      wentWell:
        "- Incident Manager coordinated Network, Database, and Cloud Infra in one shared war room\n- Zero committed transaction loss",
      couldBeImproved:
        "- Need automated stale-route pruning on cloud VPC transit attachments\n- Enable aggressive TCP keepalives on DB proxies",
      gotLucky:
        "- Read-only edge cache continued serving product catalog pages during the partition",
    },
  });

  await Promise.all([
    prisma.teamAssignment.create({
      data: {
        incidentId: incNet.id,
        teamName: "Network",
        assigneeId: priya.id,
        status: "SUBMITTED",
        whatHappened:
          "Spine-02 BGP session flapped at T+0 during automated optic telemetry polling. Because ECMP weight remained active on Link B for 90 seconds, packet loss spiked to 96% between app subnets and DB/cloud endpoints.",
        mitigationTaken:
          "Drained Spine-02 BGP peer, withdrew stale prefix advertisement, and verified clean bidirectional RTT < 1.2ms.",
        preventiveRecommendations:
          "Enable BFD (Bidirectional Forwarding Detection) with 300ms timers on all Transit Gateway BGP peers.",
        submittedAt: new Date(now.getTime() - 3 * 60 * 60 * 1000),
      },
    }),
    prisma.teamAssignment.create({
      data: {
        incidentId: incNet.id,
        teamName: "Database",
        assigneeId: devon.id,
        status: "SUBMITTED",
        whatHappened:
          "postgres-primary remained healthy internally, but all client connections from cloud-vpc-east dropped mid-flight. Half-open TCP sockets filled PgBouncer client slots even after network link restoration.",
        mitigationTaken:
          "Recycled PgBouncer idle/stale sockets and ran pg_terminate_backend on orphaned client sessions from dead app pods.",
        preventiveRecommendations:
          "Configure tcp_keepalives_idle=15 and tcp_keepalives_count=3 across PgBouncer and RDS Proxy.",
        submittedAt: new Date(now.getTime() - 90 * 60 * 1000),
      },
    }),
    prisma.teamAssignment.create({
      data: {
        incidentId: incNet.id,
        teamName: "Cloud Infrastructure",
        assigneeId: marcus.id,
        status: "IN_PROGRESS",
        whatHappened:
          "cloud-vpc-east route table rt-prod-04 failed over to a secondary NAT gateway whose elastic IP quota was exhausted during reconnect storm.",
        mitigationTaken:
          "Attached high-capacity NAT gateway and flushed stale VPC endpoint DNS caches.",
        preventiveRecommendations:
          "Audit all secondary VPC route tables via Terraform drift detection.",
      },
    }),
    prisma.teamAssignment.create({
      data: {
        incidentId: incNet.id,
        teamName: "Support",
        assigneeId: liam.id,
        status: "APPROVED",
        whatHappened:
          "182 enterprise webhook and dashboard timeout tickets arrived during the 44-minute partition.",
        mitigationTaken:
          "Published status page updates every 10 minutes and triggered replay on delayed customer exports.",
        preventiveRecommendations:
          "Add automated status-page banner webhook linked to SEV-1 Transit Gateway alerts.",
        managerFeedback: "Verified ticket counts and customer comms cadence. Approved.",
        submittedAt: new Date(now.getTime() - 4 * 60 * 60 * 1000),
        reviewedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      },
    }),
  ]);

  await Promise.all([
    prisma.timelineEvent.create({
      data: {
        incidentId: incNet.id,
        timestamp: daysFromNow(-1),
        eventType: "ALERT",
        source: "CloudWatch",
        description:
          "Transit Gateway packet drop rate crossed 85%; DB and Cloud VPC health checks failed.",
        authorName: "CloudWatch Monitor",
      },
    }),
    prisma.timelineEvent.create({
      data: {
        incidentId: incNet.id,
        timestamp: new Date(daysFromNow(-1).getTime() + 6 * 60 * 1000),
        eventType: "STATUS_CHANGE",
        source: "PIR Platform",
        description:
          "Incident Manager Maya Lin assigned Network, Database, Cloud Infrastructure, and Support teams.",
        authorName: "Maya Lin",
        authorId: maya.id,
      },
    }),
    prisma.timelineEvent.create({
      data: {
        incidentId: incNet.id,
        timestamp: new Date(daysFromNow(-1).getTime() + 28 * 60 * 1000),
        eventType: "MITIGATION",
        source: "Network Ops",
        description:
          "Drained Spine-02 BGP peer and restored Transit Gateway routing; Database team recycled stale PgBouncer sockets.",
        authorName: "Priya Nair",
        authorId: priya.id,
      },
    }),
    prisma.timelineEvent.create({
      data: {
        incidentId: incNet.id,
        timestamp: new Date(daysFromNow(-1).getTime() + 47 * 60 * 1000),
        eventType: "STATUS_CHANGE",
        source: "Datadog",
        description:
          "All DB connection pools and cloud VPC endpoints returned to 99.99% success.",
        authorName: "Maya Lin",
        authorId: maya.id,
      },
    }),
  ]);

  await Promise.all([
    prisma.actionItem.create({
      data: {
        incidentId: incNet.id,
        title: "Enable 300ms BFD timers on all Transit Gateway BGP peers",
        description:
          "Ensure link flaps fail over in <1s instead of waiting for BGP hold timer expiry.",
        sourceSection: "TEAM",
        ownerId: priya.id,
        priority: "P0",
        status: "IN_PROGRESS",
        dueDate: daysFromNow(1),
      },
    }),
    prisma.actionItem.create({
      data: {
        incidentId: incNet.id,
        title: "Enforce TCP keepalives (15s idle) on PgBouncer & RDS Proxy",
        description: "Prevent half-open database sockets from blocking pool slots after network blips.",
        sourceSection: "RCA",
        ownerId: devon.id,
        priority: "P0",
        status: "OPEN",
        dueDate: daysFromNow(2),
      },
    }),
    prisma.actionItem.create({
      data: {
        incidentId: incNet.id,
        title: "Add Terraform check validating secondary cloud VPC NAT route capacity",
        description: "Block deploys referencing decommissioned or under-provisioned NAT attachments.",
        sourceSection: "TEAM",
        ownerId: marcus.id,
        priority: "P1",
        status: "OPEN",
        dueDate: daysFromNow(6),
      },
    }),
  ]);

  // 2. SEV-1 FINALIZED: Checkout DB Connection Pool Exhaustion
  const inc1 = await prisma.incident.create({
    data: {
      incidentKey: "PIR-2026-001",
      title: "Checkout API 504 Outage from Primary Postgres Pool Exhaustion",
      status: "FINALIZED",
      severity: "SEV-1",
      rootCauseCategory: "Database",
      affectedServices: JSON.stringify([
        "checkout-api",
        "payments-gateway",
        "postgres-primary",
      ]),
      templateType: "INFRASTRUCTURE",
      occurredAt: new Date("2026-11-18T14:12:00Z"),
      detectedAt: new Date("2026-11-18T14:17:00Z"),
      resolvedAt: new Date("2026-11-18T15:04:00Z"),
      submittedForReviewAt: new Date("2026-11-20T15:00:00Z"),
      finalizedAt: new Date("2026-11-20T18:30:00Z"),
      leadId: maya.id,
      incidentManagerId: maya.id,
      managerReviewNotes:
        "All assigned teams submitted complete RCAs and action owners confirmed guardrails. Finalized by Incident Manager.",
      executiveSummary:
        "For 52 minutes on Nov 18, 100% of checkout submissions returned HTTP 504 errors after an unindexed promo-code reconciliation query held connections open on postgres-primary.",
      userImpact:
        "Approximately 14,800 checkout attempts failed across US and EU storefronts. Support received 412 priority tickets.",
      detectionMethod:
        "Datadog synthetic checkout probe fired PagerDuty SEV-1 alert 5 minutes after error rate crossed 15%.",
      primaryRootCause:
        "Deployment v2.41.0 introduced a sequential table scan on orders_ledger inside an open transaction while PgBouncer lacked statement_timeout.",
      contributingFactors:
        "- Missing composite index on (promo_batch_id, created_at)\n- Staging dataset masked query plan regression",
      fiveWhys: JSON.stringify([
        {
          level: 1,
          question: "Why did Checkout API return 504 Gateway Timeouts?",
          answer:
            "API pods waited 30s for a database connection from PgBouncer before timing out.",
        },
        {
          level: 2,
          question: "Why were all PgBouncer connections occupied?",
          answer:
            "Long-running queries from the promo reconciliation endpoint blocked all 250 pool slots.",
        },
        {
          level: 3,
          question: "Why wasn't the slow query terminated automatically?",
          answer:
            "checkout-api's Postgres role had statement_timeout set to 0 (unlimited).",
        },
      ]),
      wentWell: "- Incident command established in under 4 minutes\n- Idempotency keys prevented duplicate charges",
      couldBeImproved: "- Isolate reporting queries onto dedicated read-replica pool",
      gotLucky: "- Occurred prior to peak holiday traffic",
    },
  });

  await Promise.all([
    prisma.teamAssignment.create({
      data: {
        incidentId: inc1.id,
        teamName: "Database",
        assigneeId: devon.id,
        status: "APPROVED",
        whatHappened: "Unindexed sequential scan on 92M-row orders_ledger pinned all 250 PgBouncer slots.",
        mitigationTaken: "Terminated blocking PIDs and added concurrent composite index.",
        preventiveRecommendations: "Enforce 5s statement_timeout on OLTP database roles.",
        managerFeedback: "Verified index deployment and timeout PR.",
        submittedAt: new Date("2026-11-19T12:00:00Z"),
        reviewedAt: new Date("2026-11-20T18:00:00Z"),
      },
    }),
    prisma.teamAssignment.create({
      data: {
        incidentId: inc1.id,
        teamName: "Support",
        assigneeId: liam.id,
        status: "APPROVED",
        whatHappened: "Handled 412 priority merchant tickets during checkout outage.",
        mitigationTaken: "Issued automated merchant credit template and status updates.",
        preventiveRecommendations: "Pre-stage merchant advisory templates for payment/checkout incidents.",
        managerFeedback: "Approved.",
        submittedAt: new Date("2026-11-19T14:00:00Z"),
        reviewedAt: new Date("2026-11-20T18:10:00Z"),
      },
    }),
  ]);

  const inc1Events = await Promise.all([
    prisma.timelineEvent.create({
      data: {
        incidentId: inc1.id,
        timestamp: new Date("2026-11-18T14:17:00Z"),
        eventType: "ALERT",
        source: "Datadog",
        description: "SEV-1 Alert: checkout-api 5xx rate exceeded 15% (current: 84%).",
        authorName: "Datadog Monitor",
      },
    }),
    prisma.timelineEvent.create({
      data: {
        incidentId: inc1.id,
        timestamp: new Date("2026-11-18T14:44:00Z"),
        eventType: "MITIGATION",
        source: "ArgoCD",
        description: "Rolled back checkout-api to v2.40.3 and terminated stuck backend PIDs.",
        authorName: "Devon Brooks",
        authorId: devon.id,
      },
    }),
  ]);

  await Promise.all([
    prisma.signOff.create({
      data: {
        incidentId: inc1.id,
        userId: devon.id,
        team: "Engineering",
        status: "APPROVED",
        note: "Index migration and statement_timeout PR merged.",
        signedAt: new Date("2026-11-20T16:00:00Z"),
      },
    }),
    prisma.signOff.create({
      data: {
        incidentId: inc1.id,
        userId: priya.id,
        team: "Operations",
        status: "APPROVED",
        note: "PgBouncer saturation runbook updated.",
        signedAt: new Date("2026-11-20T17:15:00Z"),
      },
    }),
    prisma.signOff.create({
      data: {
        incidentId: inc1.id,
        userId: liam.id,
        team: "Support",
        status: "APPROVED",
        note: "Merchant credits completed.",
        signedAt: new Date("2026-11-20T18:25:00Z"),
      },
    }),
  ]);

  await Promise.all([
    prisma.actionItem.create({
      data: {
        incidentId: inc1.id,
        title: "Enforce 5s statement_timeout on checkout_app Postgres role",
        description: "Prevent runaway queries from pinning PgBouncer slots.",
        sourceSection: "RCA",
        ownerId: devon.id,
        priority: "P0",
        status: "VERIFIED",
        dueDate: daysFromNow(-15),
        verifiedAt: daysFromNow(-18),
      },
    }),
    prisma.actionItem.create({
      data: {
        incidentId: inc1.id,
        title: "Isolate promo reporting queries onto dedicated read-replica pool",
        description: "Route /internal/promo-reconcile to postgres-ro pool.",
        sourceSection: "RCA",
        ownerId: devon.id,
        priority: "P1",
        status: "IN_PROGRESS",
        dueDate: daysFromNow(-2),
      },
    }),
  ]);

  await prisma.comment.create({
    data: {
      incidentId: inc1.id,
      authorId: liam.id,
      targetType: "SECTION",
      targetSection: "IMPACT",
      body: "Confirmed final support ticket count was 412.",
      resolved: true,
      resolvedById: maya.id,
    },
  });

  await prisma.comment.create({
    data: {
      incidentId: inc1.id,
      authorId: priya.id,
      targetType: "TIMELINE_EVENT",
      timelineEventId: inc1Events[0].id,
      body: "Synthetic probe alert fired at T+5m.",
      resolved: true,
      resolvedById: maya.id,
    },
  });

  // 3. SEV-2 DRAFT: Cloud Redis Failover & Auth Cache Stampede
  const inc2 = await prisma.incident.create({
    data: {
      incidentKey: "PIR-2026-002",
      title: "Cloud Redis Failover Triggered Auth JWKS Cache Stampede",
      status: "DRAFT",
      severity: "SEV-2",
      rootCauseCategory: "Cloud Infrastructure",
      affectedServices: JSON.stringify([
        "auth-service",
        "api-gateway",
        "redis-session-cluster",
      ]),
      templateType: "DEPLOYMENT",
      occurredAt: daysFromNow(-4),
      detectedAt: new Date(daysFromNow(-4).getTime() + 8 * 60 * 1000),
      resolvedAt: new Date(daysFromNow(-4).getTime() + 41 * 60 * 1000),
      leadId: marcus.id,
      incidentManagerId: maya.id,
      executiveSummary:
        "During a scheduled cloud Redis primary node replacement, cold cache misses caused auth-service to saturate upstream identity provider rate limits for 33 minutes.",
      userImpact:
        "18% of API requests and mobile logins experienced 401/503 responses.",
      detectionMethod: "API Gateway 503 latency spike alert.",
      primaryRootCause:
        "auth-service used uniform 300s TTL without jitter or singleflight coalescing.",
      contributingFactors:
        "- No local in-memory L1 fallback cache for JWKS keys\n- Maintenance ran during peak EU morning logins",
      fiveWhys: JSON.stringify([
        {
          level: 1,
          question: "Why did logins fail with 503 after Redis failover?",
          answer: "auth-service exceeded upstream IdP rate limits.",
        },
        {
          level: 2,
          question: "Why did auth-service send thousands of requests/min?",
          answer: "All 120 pods missed Redis simultaneously.",
        },
      ]),
      wentWell: "- Raising IdP burst quota restored traffic in 6 minutes",
      couldBeImproved: "- Add L1 in-memory cache and jittered TTLs",
      gotLucky: "- IdP support engineer was online in shared channel",
    },
  });

  await Promise.all([
    prisma.teamAssignment.create({
      data: {
        incidentId: inc2.id,
        teamName: "Cloud Infrastructure",
        assigneeId: marcus.id,
        status: "SUBMITTED",
        whatHappened: "ElastiCache node replacement flushed active JWKS key cache at 09:15 UTC.",
        mitigationTaken: "Verified cluster replication health and rescheduled future maintenance to 03:00 UTC.",
        preventiveRecommendations: "Require multi-AZ cache warm-up before node swap.",
        submittedAt: daysFromNow(-2),
      },
    }),
    prisma.teamAssignment.create({
      data: {
        incidentId: inc2.id,
        teamName: "Engineering",
        assigneeId: devon.id,
        status: "ASSIGNED",
        whatHappened: "",
        mitigationTaken: "",
        preventiveRecommendations: "",
      },
    }),
  ]);

  await prisma.actionItem.create({
    data: {
      incidentId: inc2.id,
      title: "Add in-memory L1 JWKS cache with stale-while-revalidate",
      description: "Serve valid keys from pod memory if Redis or IdP is unreachable.",
      sourceSection: "RCA",
      ownerId: devon.id,
      priority: "P0",
      status: "IN_PROGRESS",
      dueDate: daysFromNow(1),
    },
  });

  console.log(
    "Seeded 5 users (including Incident Manager, Network, Database, Cloud Infrastructure, Support), 3 incidents, team assignments, timelines, and action items."
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
