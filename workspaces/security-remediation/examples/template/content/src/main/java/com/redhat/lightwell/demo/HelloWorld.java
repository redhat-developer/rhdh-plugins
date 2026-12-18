package com.redhat.lightwell.demo;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class HelloWorld {

    private static final Logger LOG = LoggerFactory.getLogger(HelloWorld.class);

    private HelloWorld() {}

    public static void main(String[] args) {
        LOG.info("Hello from the Lightwell remediation demo");
    }
}
