/**
 * Experience Network Demo - Interactive Visualization
 * 
 * This application demonstrates three key concepts:
 * 1. Traditional vs Experience-based networking comparison
 * 2. Experience link verification (rule-based and LLM-assisted)
 * 3. Union Find algorithm for building connected components
 * 
 * Architecture:
 * - NetworkVisualization: Main application controller
 * - UnionFind: Efficient disjoint set data structure
 * - D3.js: Force-directed graph visualizations
 * - Experience verification: Smart matching algorithms
 */

class NetworkVisualization {
    constructor() {
        this.userNetworkData = null;
        this.experienceNetworkData = null;
        this.userSimulation = null;
        this.experienceSimulation = null;
        this.fakeUsers = [];
        this.userZoom = null;
        this.experienceZoom = null;
        this.selectedExperience = null;
        this.selectedUser = null;
        this.selectedEdge = null;
        this.modalZoom = null;
        this.currentModalType = null;
        
        // Union Find algorithm demo properties
        this.unionFind = null;
        this.ufExperiences = [];
        this.ufLinks = [];
        this.ufSvg = null;
        this.ufSimulation = null;
        this.ufStepCounter = 0;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.generateNetworks(8);
        this.renderNetworks();
    }

    setupEventListeners() {
        document.getElementById('reset-zoom-user').addEventListener('click', () => this.resetUserZoom());
        document.getElementById('reset-zoom-experience').addEventListener('click', () => this.resetExperienceZoom());
        document.getElementById('enlarge-user').addEventListener('click', () => this.enlargeNetwork('user'));
        document.getElementById('enlarge-experience').addEventListener('click', () => this.enlargeNetwork('experience'));
        document.getElementById('close-modal').addEventListener('click', () => this.closeModal());
        document.getElementById('add-fake-user').addEventListener('click', () => this.addFakeUser());
        document.getElementById('detect-fake').addEventListener('click', () => this.detectFakeAccounts());
        
        // Combined experience verification event listeners
        document.getElementById('load-sample').addEventListener('click', () => this.loadSampleData());
        document.getElementById('verify-rule-based').addEventListener('click', () => this.verifyExperienceLink());
        document.getElementById('generate-llm-prompt').addEventListener('click', () => this.generateCopyablePrompt());
        document.getElementById('clear-form').addEventListener('click', () => this.clearDemoForm());
        
        // Union Find demo event listeners
        document.getElementById('reset-union-find').addEventListener('click', () => this.resetUnionFind());
        document.getElementById('add-random-experiences').addEventListener('click', () => this.addRandomExperiences());
        document.getElementById('show-final-networks').addEventListener('click', () => this.showFinalNetworks());
        
        // Close modal when clicking outside of it
        document.getElementById('network-modal').addEventListener('click', (e) => {
            if (e.target.id === 'network-modal') {
                this.closeModal();
            }
        });
        
        const sizeSlider = document.getElementById('network-size');
        sizeSlider.addEventListener('input', (e) => {
            document.getElementById('size-value').textContent = e.target.value;
            this.generateNetworks(parseInt(e.target.value));
            this.renderNetworks();
        });
    }

    generateNetworks(numUsers) {
        this.fakeUsers = [];
        this.selectedExperience = null;
        this.selectedUser = null;
        this.clearEdgeHighlights();
        this.generateUserNetwork(numUsers);
        this.generateExperienceNetwork(numUsers);
    }

    generateUserNetwork(numUsers) {
        const nodes = [];
        const links = [];

        // Create user nodes
        for (let i = 0; i < numUsers; i++) {
            nodes.push({
                id: `user-${i}`,
                name: `User ${i + 1}`,
                type: 'user',
                fake: false,
                x: Math.random() * 300 + 100,
                y: Math.random() * 300 + 50
            });
        }

        // Create random connections (more connected than experience network)
        for (let i = 0; i < numUsers; i++) {
            const numConnections = Math.floor(Math.random() * 3) + 1;
            for (let j = 0; j < numConnections; j++) {
                const target = Math.floor(Math.random() * numUsers);
                if (target !== i && !links.some(l => 
                    (l.source.id === `user-${i}` && l.target.id === `user-${target}`) ||
                    (l.source.id === `user-${target}` && l.target.id === `user-${i}`)
                )) {
                    links.push({
                        source: `user-${i}`,
                        target: `user-${target}`,
                        type: 'user-connection'
                    });
                }
            }
        }

        this.userNetworkData = { nodes, links };
    }

    generateExperienceNetwork(numUsers) {
        const nodes = [];
        const links = [];
        const experienceTypes = [
            { name: 'University A', type: 'education', color: '#4CAF50' },
            { name: 'University B', type: 'education', color: '#2196F3' },
            { name: 'Company X', type: 'work', color: '#FF9800' },
            { name: 'Company Y', type: 'work', color: '#9C27B0' },
            { name: 'Conference Z', type: 'event', color: '#F44336' }
        ];

        // Create user nodes
        for (let i = 0; i < numUsers; i++) {
            nodes.push({
                id: `exp-user-${i}`,
                name: `User ${i + 1}`,
                type: 'user',
                fake: false,
                x: Math.random() * 200 + 50,
                y: Math.random() * 300 + 50
            });
        }

        const userExperiences = {}; // Track experiences by type for connections

        // Create individual user experiences with more strategic distribution
        for (let i = 0; i < numUsers; i++) {
            const userId = `exp-user-${i}`;
            // Users have 1-2 experiences (reduced for less connectivity)
            const numExperiences = Math.floor(Math.random() * 2) + 1;
            const userExpTypes = [];
            
            // Some users are more likely to have certain experiences (create clusters)
            let availableTypes = [...experienceTypes];
            
            // Create some bias for clustering
            if (i < numUsers / 3) {
                // First third more likely to have education experiences
                availableTypes = availableTypes.sort((a, b) => 
                    (a.type === 'education' ? -1 : 1) - (b.type === 'education' ? -1 : 1)
                );
            } else if (i < 2 * numUsers / 3) {
                // Middle third more likely to have work experiences  
                availableTypes = availableTypes.sort((a, b) => 
                    (a.type === 'work' ? -1 : 1) - (b.type === 'work' ? -1 : 1)
                );
            }
            // Last third can have any experience (creates bridges)
            
            for (let j = 0; j < numExperiences; j++) {
                let expTypeIndex;
                do {
                    // Bias toward first few types for clustering
                    const bias = Math.random() < 0.6 ? Math.floor(Math.random() * 3) : Math.floor(Math.random() * availableTypes.length);
                    expTypeIndex = availableTypes.findIndex(type => type === availableTypes[bias]);
                    if (expTypeIndex === -1) expTypeIndex = Math.floor(Math.random() * availableTypes.length);
                } while (userExpTypes.includes(expTypeIndex));
                
                userExpTypes.push(expTypeIndex);
                const expType = availableTypes[expTypeIndex];
                
                // Create individual user experience node
                const userExpId = `user-${i}-exp-${expTypeIndex}`;
                const userExpNode = {
                    id: userExpId,
                    name: `${expType.name}`,
                    type: 'user-experience',
                    experienceType: expType.type,
                    color: expType.color,
                    userId: userId,
                    orgName: expType.name,
                    fake: false,
                    x: Math.random() * 200 + 300,
                    y: Math.random() * 300 + 50
                };
                
                nodes.push(userExpNode);
                
                // Connect user to their experience
                links.push({
                    source: userId,
                    target: userExpId,
                    type: 'user-to-experience'
                });
                
                // Group experiences by type for later connections
                if (!userExperiences[expType.name]) {
                    userExperiences[expType.name] = [];
                }
                userExperiences[expType.name].push(userExpId);
            }
        }

        // Create connections between same-type experiences (shared experiences)
        // But not fully connected - create more realistic partial connections
        Object.keys(userExperiences).forEach(expTypeName => {
            const expList = userExperiences[expTypeName];
            
            if (expList.length <= 1) return; // Skip if only one experience
            
            // Instead of connecting all to all, create a more sparse connection pattern
            if (expList.length === 2) {
                // With 2 nodes, connect them if random chance
                if (Math.random() < 0.8) {
                    links.push({
                        source: expList[0],
                        target: expList[1],
                        type: 'shared-experience',
                        sharedType: expTypeName
                    });
                }
            } else {
                // With 3+ nodes, create partial connections
                // Each node connects to 1-2 others (not all)
                for (let i = 0; i < expList.length; i++) {
                    const maxConnections = Math.min(2, expList.length - 1);
                    const numConnections = Math.floor(Math.random() * maxConnections) + 1;
                    
                    const availableTargets = expList.filter((_, index) => index !== i);
                    const shuffledTargets = availableTargets.sort(() => Math.random() - 0.5);
                    
                    for (let j = 0; j < numConnections && j < shuffledTargets.length; j++) {
                        // Avoid duplicate links
                        const source = expList[i];
                        const target = shuffledTargets[j];
                        const linkExists = links.some(link => 
                            (link.source === source && link.target === target) ||
                            (link.source === target && link.target === source)
                        );
                        
                        if (!linkExists) {
                            links.push({
                                source: source,
                                target: target,
                                type: 'shared-experience',
                                sharedType: expTypeName
                            });
                        }
                    }
                }
            }
        });

        this.experienceNetworkData = { nodes, links };
    }

    renderNetworks() {
        this.renderUserNetwork();
        this.renderExperienceNetwork();
    }

    renderUserNetwork() {
        const svg = d3.select('#user-svg');
        svg.selectAll('*').remove();

        const width = svg.node().getBoundingClientRect().width;
        const height = 400;

        // Create zoom behavior
        this.userZoom = d3.zoom()
            .scaleExtent([0.1, 10])
            .on('zoom', (event) => {
                g.attr('transform', event.transform);
            });

        svg.call(this.userZoom);

        // Create a group for all network elements (so zoom applies to everything)
        const g = svg.append('g');

        this.userSimulation = d3.forceSimulation(this.userNetworkData.nodes)
            .force('link', d3.forceLink(this.userNetworkData.links).id(d => d.id).distance(80))
            .force('charge', d3.forceManyBody().strength(-200))
            .force('center', d3.forceCenter(width / 2, height / 2))
            .force('collision', d3.forceCollide().radius(25))
            .force('x', d3.forceX(width / 2).strength(0.1))
            .force('y', d3.forceY(height / 2).strength(0.1));

        // Create invisible thick lines for better click detection
        const linkClickTarget = g.append('g')
            .selectAll('line')
            .data(this.userNetworkData.links)
            .enter().append('line')
            .attr('class', 'link-target user-link')
            .attr('stroke', 'transparent')
            .attr('stroke-width', 10)
            .style('cursor', 'pointer')
            .on('click', (event, d) => {
                event.stopPropagation();
                this.showRelationshipInfo(d, 'user');
            });
        
        // Create visible links
        const link = g.append('g')
            .selectAll('line')
            .data(this.userNetworkData.links)
            .enter().append('line')
            .attr('class', 'link user-link')
            .attr('stroke', '#999')
            .attr('stroke-width', 2)
            .style('pointer-events', 'none');

        // Create nodes
        const node = g.append('g')
            .selectAll('circle')
            .data(this.userNetworkData.nodes)
            .enter().append('circle')
            .attr('class', d => `node user-node ${d.fake ? 'fake' : ''}`)
            .attr('r', 15)
            .attr('fill', d => d.fake ? '#ff4444' : '#4CAF50')
            .call(d3.drag()
                .on('start', (event, d) => this.dragstarted(event, d, this.userSimulation))
                .on('drag', (event, d) => this.dragged(event, d))
                .on('end', (event, d) => this.dragended(event, d, this.userSimulation)));

        // Add labels
        const label = g.append('g')
            .selectAll('text')
            .data(this.userNetworkData.nodes)
            .enter().append('text')
            .attr('class', 'label')
            .attr('text-anchor', 'middle')
            .attr('dy', '.35em')
            .attr('font-size', '10px')
            .attr('fill', 'white')
            .text(d => d.name.split(' ')[1]);

        this.userSimulation.on('tick', () => {
            // Constrain nodes to viewport
            this.userNetworkData.nodes.forEach(d => {
                d.x = Math.max(30, Math.min(width - 30, d.x));
                d.y = Math.max(30, Math.min(height - 30, d.y));
            });

            linkClickTarget
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);

            link
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);

            node
                .attr('cx', d => d.x)
                .attr('cy', d => d.y);

            label
                .attr('x', d => d.x)
                .attr('y', d => d.y);
        });
    }

    renderExperienceNetwork() {
        const svg = d3.select('#experience-svg');
        svg.selectAll('*').remove();

        const width = svg.node().getBoundingClientRect().width;
        const height = 400;

        // Create zoom behavior for experience network
        this.experienceZoom = d3.zoom()
            .scaleExtent([0.1, 10])
            .on('zoom', (event) => {
                g.attr('transform', event.transform);
            });

        svg.call(this.experienceZoom);

        // Create a group for all network elements (so zoom applies to everything)
        const g = svg.append('g');

        this.experienceSimulation = d3.forceSimulation(this.experienceNetworkData.nodes)
            .force('link', d3.forceLink(this.experienceNetworkData.links).id(d => d.id).distance(d => 
                d.type === 'user-experience' ? 80 : 100
            ))
            .force('charge', d3.forceManyBody().strength(-200))
            .force('center', d3.forceCenter(width / 2, height / 2))
            .force('collision', d3.forceCollide().radius(25))
            .force('x', d3.forceX(width / 2).strength(0.1))
            .force('y', d3.forceY(height / 2).strength(0.1));

        // Create invisible thick lines for better click detection
        const linkClickTarget = g.append('g')
            .selectAll('line')
            .data(this.experienceNetworkData.links)
            .enter().append('line')
            .attr('class', d => `link-target ${d.type}`)
            .attr('stroke', 'transparent')
            .attr('stroke-width', 10)
            .style('cursor', 'pointer')
            .on('click', (event, d) => {
                event.stopPropagation();
                this.showRelationshipInfo(d, 'experience');
            });
        
        // Create visible links
        const link = g.append('g')
            .selectAll('line')
            .data(this.experienceNetworkData.links)
            .enter().append('line')
            .attr('class', d => `link ${d.type}`)
            .attr('stroke', d => {
                switch(d.type) {
                    case 'user-to-experience': return '#666';
                    case 'shared-experience': return '#4CAF50';
                    default: return '#999';
                }
            })
            .attr('stroke-width', d => {
                if (d.type === 'shared-experience') return 3;
                return d.type === 'user-to-experience' ? 2 : 1;
            })
            .attr('stroke-dasharray', d => d.type === 'user-to-experience' ? '5,5' : 'none')
            .style('pointer-events', 'none');

        // Create nodes
        const node = g.append('g')
            .selectAll('circle')
            .data(this.experienceNetworkData.nodes)
            .enter().append('circle')
            .attr('class', d => `node ${d.type}-node ${d.fake ? 'fake' : ''}`)
            .attr('r', d => d.type === 'user-experience' ? 16 : 12)
            .attr('fill', d => {
                if (d.fake) return '#ff4444';
                if (d.type === 'user-experience') return d.color;
                return '#2196F3'; // users
            })
            .style('cursor', 'pointer')
            .on('click', (event, d) => {
                // Clear edge highlights when clicking nodes
                this.clearEdgeHighlights();
                
                if (d.type === 'user-experience') {
                    // Toggle highlighting if clicking the same experience
                    if (this.selectedExperience && this.selectedExperience.id === d.id) {
                        this.clearHighlights();
                        this.selectedExperience = null;
                    } else {
                        this.showExperienceUsersDialog(d);
                        this.highlightExperienceNetwork(d);
                        this.selectedExperience = d;
                        this.selectedUser = null;
                    }
                } else {
                    // User node clicked - show user's experiences in dialog and highlight
                    if (this.selectedUser && this.selectedUser.id === d.id) {
                        this.clearHighlights();
                        this.selectedUser = null;
                    } else {
                        this.showUserExperiencesDialog(d);
                        this.highlightUserExperiences(d);
                        this.selectedUser = d;
                        this.selectedExperience = null;
                    }
                }
            })
            .call(d3.drag()
                .on('start', (event, d) => this.dragstarted(event, d, this.experienceSimulation))
                .on('drag', (event, d) => this.dragged(event, d))
                .on('end', (event, d) => this.dragended(event, d, this.experienceSimulation)));

        // Add labels (only for user nodes, not experience nodes)
        const label = g.append('g')
            .selectAll('text')
            .data(this.experienceNetworkData.nodes.filter(d => d.type === 'user'))
            .enter().append('text')
            .attr('class', 'label')
            .attr('text-anchor', 'middle')
            .attr('dy', '.35em')
            .attr('font-size', '9px')
            .attr('fill', 'white')
            .text(d => d.name.split(' ')[1]); // user names

        this.experienceSimulation.on('tick', () => {
            // Constrain nodes to viewport
            this.experienceNetworkData.nodes.forEach(d => {
                const radius = d.type === 'user-experience' ? 20 : 15;
                d.x = Math.max(radius, Math.min(width - radius, d.x));
                d.y = Math.max(radius, Math.min(height - radius, d.y));
            });

            linkClickTarget
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);

            link
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);

            node
                .attr('cx', d => d.x)
                .attr('cy', d => d.y);

            label
                .attr('x', d => d.x)
                .attr('y', d => d.y);
        });
    }

    animateUserNetwork() {
        if (this.userSimulation) {
            this.userSimulation.alpha(1).restart();
            
            d3.select('#user-svg').selectAll('.user-link')
                .attr('stroke', '#ff6b6b');
            
            setTimeout(() => {
                d3.select('#user-svg').selectAll('.user-link')
                    .attr('stroke', '#999');
            }, 0);
        }
    }

    animateExperienceNetwork() {
        if (this.experienceSimulation) {
            this.experienceSimulation.alpha(1).restart();
            
            // Highlight shared experience connections
            d3.select('#experience-svg').selectAll('.shared-experience')
                .attr('stroke', '#ffd93d')
                .attr('stroke-width', 6);
            
            setTimeout(() => {
                d3.select('#experience-svg').selectAll('.shared-experience')
                    .attr('stroke', '#4CAF50')
                    .attr('stroke-width', 3);
            }, 0);
                
            // Also highlight user-to-experience connections briefly
            d3.select('#experience-svg').selectAll('.user-to-experience')
                .attr('stroke', '#2196F3')
                .attr('stroke-width', 3);
            
            setTimeout(() => {
                d3.select('#experience-svg').selectAll('.user-to-experience')
                    .attr('stroke', '#666')
                    .attr('stroke-width', 2);
            }, 0);
        }
    }

    resetNetworks() {
        const size = parseInt(document.getElementById('network-size').value);
        this.generateNetworks(size);
        this.renderNetworks();
    }

    addFakeUser() {
        // Get SVG dimensions for proper positioning
        const userSvg = d3.select('#user-svg');
        const expSvg = d3.select('#experience-svg');
        const userWidth = userSvg.node().getBoundingClientRect().width;
        const expWidth = expSvg.node().getBoundingClientRect().width;
        const height = 400;

        // Add fake user to user network
        const fakeUserId = `fake-user-${this.fakeUsers.length}`;
        const fakeUserNode = {
            id: fakeUserId,
            name: `Fake User ${this.fakeUsers.length + 1}`,
            type: 'user',
            fake: true,
            x: Math.random() * (userWidth - 60) + 30,
            y: Math.random() * (height - 60) + 30
        };
        
        this.userNetworkData.nodes.push(fakeUserNode);
        this.fakeUsers.push(fakeUserId);

        // Add some random connections to make it look legitimate
        const numConnections = Math.floor(Math.random() * 2) + 1;
        for (let i = 0; i < numConnections; i++) {
            const targetIndex = Math.floor(Math.random() * (this.userNetworkData.nodes.length - 1));
            const targetId = this.userNetworkData.nodes[targetIndex].id;
            
            if (targetId !== fakeUserId) {
                this.userNetworkData.links.push({
                    source: fakeUserId,
                    target: targetId,
                    type: 'user-connection'
                });
            }
        }

        // Add fake user to experience network with fake experiences
        const fakeExpUserId = `exp-fake-user-${this.fakeUsers.length - 1}`;
        const fakeExpUserNode = {
            id: fakeExpUserId,
            name: `Fake User ${this.fakeUsers.length}`,
            type: 'user',
            fake: true,
            x: Math.random() * (expWidth - 60) + 30,
            y: Math.random() * (height - 60) + 30
        };
        
        this.experienceNetworkData.nodes.push(fakeExpUserNode);

        // Create fake experience for this user
        const fakeExpId = `user-fake-${this.fakeUsers.length - 1}-exp-fake`;
        const fakeExpNode = {
            id: fakeExpId,
            name: `Fake Org ${this.fakeUsers.length}`,
            type: 'user-experience',
            experienceType: 'fake',
            color: '#ff4444',
            userId: fakeExpUserId,
            orgName: `Fake Org ${this.fakeUsers.length}`,
            fake: true,
            x: Math.random() * (expWidth - 100) + 50,
            y: Math.random() * (height - 100) + 50
        };
        
        this.experienceNetworkData.nodes.push(fakeExpNode);
        this.experienceNetworkData.links.push({
            source: fakeExpUserId,
            target: fakeExpId,
            type: 'user-to-experience'
        });

        this.renderNetworks();
    }

    detectFakeAccounts() {
        // Highlight fake accounts and their connections
        d3.selectAll('.fake')
            .attr('r', 25)
            .attr('stroke', '#ff0000')
            .attr('stroke-width', 4);
        
        setTimeout(() => {
            d3.selectAll('.fake')
                .attr('r', d => d.type === 'user-experience' ? 16 : 12)
                .attr('stroke', 'none');
        }, 0);

        // Show alert
        setTimeout(() => {
            alert(`Detected ${this.fakeUsers.length} fake accounts! In the experience network, fake accounts are easier to identify because they typically connect to other fake experiences or form isolated clusters.`);
        }, 2000);
    }

    resetUserZoom() {
        if (this.userZoom) {
            d3.select('#user-svg').call(
                this.userZoom.transform,
                d3.zoomIdentity
            );
        }
    }

    resetExperienceZoom() {
        if (this.experienceZoom) {
            d3.select('#experience-svg').call(
                this.experienceZoom.transform,
                d3.zoomIdentity
            );
        }
    }

    highlightExperienceNetwork(clickedExperience) {
        // Clear any existing highlights
        this.clearHighlights();

        // Find all nodes and links related to this experience
        const relatedNodeIds = new Set();
        const relatedLinkIds = new Set();
        
        // Add the clicked experience
        relatedNodeIds.add(clickedExperience.id);
        
        // Find all users connected to this experience
        this.experienceNetworkData.links.forEach(link => {
            if (link.type === 'user-to-experience') {
                if (link.target.id === clickedExperience.id || link.target === clickedExperience.id) {
                    relatedNodeIds.add(link.source.id || link.source);
                    relatedLinkIds.add(`${link.source.id || link.source}-${link.target.id || link.target}`);
                }
                if (link.source.id === clickedExperience.id || link.source === clickedExperience.id) {
                    relatedNodeIds.add(link.target.id || link.target);
                    relatedLinkIds.add(`${link.source.id || link.source}-${link.target.id || link.target}`);
                }
            }
        });

        // Find all other experiences of the same type (shared experiences)
        this.experienceNetworkData.links.forEach(link => {
            if (link.type === 'shared-experience' && link.sharedType === clickedExperience.orgName) {
                relatedNodeIds.add(link.source.id || link.source);
                relatedNodeIds.add(link.target.id || link.target);
                relatedLinkIds.add(`${link.source.id || link.source}-${link.target.id || link.target}`);
                
                // Also add users connected to these related experiences
                this.experienceNetworkData.links.forEach(userLink => {
                    if (userLink.type === 'user-to-experience') {
                        if (userLink.target.id === (link.source.id || link.source) || userLink.target === (link.source.id || link.source)) {
                            relatedNodeIds.add(userLink.source.id || userLink.source);
                            relatedLinkIds.add(`${userLink.source.id || userLink.source}-${userLink.target.id || userLink.target}`);
                        }
                        if (userLink.target.id === (link.target.id || link.target) || userLink.target === (link.target.id || link.target)) {
                            relatedNodeIds.add(userLink.source.id || userLink.source);
                            relatedLinkIds.add(`${userLink.source.id || userLink.source}-${userLink.target.id || userLink.target}`);
                        }
                    }
                });
            }
        });

        // Apply highlighting to nodes
        d3.select('#experience-svg').selectAll('.node')
            .style('opacity', d => relatedNodeIds.has(d.id) ? 1 : 0.2)
            .attr('stroke', d => relatedNodeIds.has(d.id) ? '#FFD700' : 'none')
            .attr('stroke-width', d => relatedNodeIds.has(d.id) ? 3 : 0);

        // Apply highlighting to links
        d3.select('#experience-svg').selectAll('.link')
            .style('opacity', d => {
                const linkId1 = `${d.source.id || d.source}-${d.target.id || d.target}`;
                const linkId2 = `${d.target.id || d.target}-${d.source.id || d.source}`;
                return relatedLinkIds.has(linkId1) || relatedLinkIds.has(linkId2) ? 1 : 0.1;
            })
            .attr('stroke-width', d => {
                const linkId1 = `${d.source.id || d.source}-${d.target.id || d.target}`;
                const linkId2 = `${d.target.id || d.target}-${d.source.id || d.source}`;
                if (relatedLinkIds.has(linkId1) || relatedLinkIds.has(linkId2)) {
                    return d.type === 'shared-experience' ? 5 : 3;
                }
                return d.type === 'shared-experience' ? 3 : 2;
            });

        // Apply highlighting to labels (only user labels now)
        d3.select('#experience-svg').selectAll('.label')
            .style('opacity', d => relatedNodeIds.has(d.id) ? 1 : 0.3)
            .style('font-weight', d => relatedNodeIds.has(d.id) ? 'bold' : 'normal');
    }

    highlightUserExperiences(clickedUser) {
        // Clear any existing highlights
        this.clearHighlights();

        // Find all nodes and links related to this user
        const relatedNodeIds = new Set();
        const relatedLinkIds = new Set();
        
        // Add the clicked user
        relatedNodeIds.add(clickedUser.id);
        
        // Find all experiences connected to this user
        this.experienceNetworkData.links.forEach(link => {
            if (link.type === 'user-to-experience') {
                if (link.source.id === clickedUser.id || link.source === clickedUser.id) {
                    relatedNodeIds.add(link.target.id || link.target);
                    relatedLinkIds.add(`${link.source.id || link.source}-${link.target.id || link.target}`);
                }
                if (link.target.id === clickedUser.id || link.target === clickedUser.id) {
                    relatedNodeIds.add(link.source.id || link.source);
                    relatedLinkIds.add(`${link.source.id || link.source}-${link.target.id || link.target}`);
                }
            }
        });

        // Apply highlighting to nodes
        d3.select('#experience-svg').selectAll('.node')
            .style('opacity', d => relatedNodeIds.has(d.id) ? 1 : 0.2)
            .attr('stroke', d => relatedNodeIds.has(d.id) ? '#FFD700' : 'none')
            .attr('stroke-width', d => relatedNodeIds.has(d.id) ? 3 : 0);

        // Apply highlighting to links
        d3.select('#experience-svg').selectAll('.link')
            .style('opacity', d => {
                const linkId1 = `${d.source.id || d.source}-${d.target.id || d.target}`;
                const linkId2 = `${d.target.id || d.target}-${d.source.id || d.source}`;
                return relatedLinkIds.has(linkId1) || relatedLinkIds.has(linkId2) ? 1 : 0.1;
            })
            .attr('stroke-width', d => {
                const linkId1 = `${d.source.id || d.source}-${d.target.id || d.target}`;
                const linkId2 = `${d.target.id || d.target}-${d.source.id || d.source}`;
                if (relatedLinkIds.has(linkId1) || relatedLinkIds.has(linkId2)) {
                    return d.type === 'user-to-experience' ? 4 : 2;
                }
                return d.type === 'shared-experience' ? 3 : 2;
            });

        // Apply highlighting to labels
        d3.select('#experience-svg').selectAll('.label')
            .style('opacity', d => relatedNodeIds.has(d.id) ? 1 : 0.3)
            .style('font-weight', d => relatedNodeIds.has(d.id) ? 'bold' : 'normal');
    }

    clearHighlights() {
        // Clear edge highlights first
        this.clearEdgeHighlights();
        
        // Reset all nodes
        d3.select('#experience-svg').selectAll('.node')
            .style('opacity', 1)
            .attr('stroke', 'none')
            .attr('stroke-width', 0);

        // Reset all links
        d3.select('#experience-svg').selectAll('.link')
            .style('opacity', d => {
                switch(d.type) {
                    case 'user-to-experience': return 0.7;
                    case 'shared-experience': return 0.9;
                    default: return 0.8;
                }
            })
            .attr('stroke-width', d => {
                if (d.type === 'shared-experience') return 3;
                return d.type === 'user-to-experience' ? 2 : 1;
            });

        // Reset all labels
        d3.select('#experience-svg').selectAll('.label')
            .style('opacity', 1)
            .style('font-weight', '500');
    }

    enlargeNetwork(type) {
        const modal = document.getElementById('network-modal');
        const modalTitle = document.getElementById('modal-title');
        const modalLegend = document.getElementById('modal-legend');
        
        this.currentModalType = type;
        
        // Show modal first
        modal.style.display = 'block';
        
        // Render immediately
        if (type === 'user') {
            modalTitle.textContent = 'User Network - Enlarged View';
            modalLegend.style.display = 'none';
            setTimeout(() => this.renderModalUserNetwork(), 0);
        } else {
            modalTitle.textContent = 'Experience Network - Enlarged View';
            modalLegend.style.display = 'block';
            setTimeout(() => this.renderModalExperienceNetwork(), 0);
        }
    }

    closeModal() {
        const modal = document.getElementById('network-modal');
        modal.style.display = 'none';
        this.currentModalType = null;
        
        // Clear the modal SVG
        d3.select('#modal-svg').selectAll('*').remove();
    }

    renderModalUserNetwork() {
        const svg = d3.select('#modal-svg');
        svg.selectAll('*').remove();

        // Force a specific size for the modal SVG
        const modalCanvas = document.getElementById('modal-canvas');
        const canvasRect = modalCanvas.getBoundingClientRect();
        const width = canvasRect.width - 40; // Account for padding
        const height = canvasRect.height - 40;
        
        console.log('Modal canvas dimensions:', width, height);

        // Use original network data but with fresh random positions
        const modalNodes = this.userNetworkData.nodes.map(d => ({
            ...d,
            x: Math.random() * width,
            y: Math.random() * height
        }));

        // Create fresh links with string IDs to avoid object reference issues
        const modalLinks = this.userNetworkData.links.map(d => ({
            source: d.source.id || d.source,
            target: d.target.id || d.target,
            type: d.type
        }));

        // Create zoom behavior
        this.modalZoom = d3.zoom()
            .scaleExtent([0.1, 10])
            .on('zoom', (event) => {
                g.attr('transform', event.transform);
            });

        svg.call(this.modalZoom);

        // Create a group for all network elements
        const g = svg.append('g');

        // Stop any existing simulation first
        const modalSimulation = d3.forceSimulation()
            .stop();

        // Set up the simulation with the nodes
        modalSimulation.nodes(modalNodes);
        
        // Add forces one by one
        modalSimulation
            .force('link', d3.forceLink(modalLinks).id(d => d.id).distance(120).strength(0.5))
            .force('charge', d3.forceManyBody().strength(-400))
            .force('center', d3.forceCenter(width / 2, height / 2))
            .force('collision', d3.forceCollide().radius(30).strength(1))
            .force('x', d3.forceX(width / 2).strength(0.05))
            .force('y', d3.forceY(height / 2).strength(0.05));

        // Create invisible thick lines for better click detection
        const linkClickTarget = g.append('g')
            .selectAll('line')
            .data(modalLinks)
            .enter().append('line')
            .attr('class', 'link-target user-link')
            .attr('stroke', 'transparent')
            .attr('stroke-width', 12)
            .style('cursor', 'pointer')
            .on('click', (event, d) => {
                event.stopPropagation();
                this.showRelationshipInfo(d, 'user');
            });
        
        // Create visible links
        const link = g.append('g')
            .selectAll('line')
            .data(modalLinks)
            .enter().append('line')
            .attr('class', 'link user-link')
            .attr('stroke', '#999')
            .attr('stroke-width', 3)
            .style('pointer-events', 'none');

        // Create nodes
        const node = g.append('g')
            .selectAll('circle')
            .data(modalNodes)
            .enter().append('circle')
            .attr('class', d => `node user-node ${d.fake ? 'fake' : ''}`)
            .attr('r', 20)
            .attr('fill', d => d.fake ? '#ff4444' : '#4CAF50')
            .call(d3.drag()
                .on('start', (event, d) => this.dragstarted(event, d, modalSimulation))
                .on('drag', (event, d) => this.dragged(event, d))
                .on('end', (event, d) => this.dragended(event, d, modalSimulation)));

        // Add labels
        const label = g.append('g')
            .selectAll('text')
            .data(modalNodes)
            .enter().append('text')
            .attr('class', 'label')
            .attr('text-anchor', 'middle')
            .attr('dy', '.35em')
            .attr('font-size', '12px')
            .attr('fill', 'white')
            .text(d => d.name.split(' ')[1]);

        modalSimulation.on('tick', () => {
            // Constrain nodes to viewport
            modalNodes.forEach(d => {
                d.x = Math.max(30, Math.min(width - 30, d.x));
                d.y = Math.max(30, Math.min(height - 30, d.y));
            });

            linkClickTarget
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);

            link
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);

            node
                .attr('cx', d => d.x)
                .attr('cy', d => d.y);

            label
                .attr('x', d => d.x)
                .attr('y', d => d.y);
        });

        // Add initial positions to nodes immediately - use full canvas
        modalNodes.forEach(d => {
            d.x = Math.random() * width;
            d.y = Math.random() * height;
        });

        // Set initial positions for visual elements
        node.attr('cx', d => d.x).attr('cy', d => d.y);
        label.attr('x', d => d.x).attr('y', d => d.y);

        // Force restart the simulation immediately
        modalSimulation.alphaTarget(0.3).restart();
        modalSimulation.alpha(1);
    }

    renderModalExperienceNetwork() {
        const svg = d3.select('#modal-svg');
        svg.selectAll('*').remove();

        // Force a specific size for the modal SVG
        const modalCanvas = document.getElementById('modal-canvas');
        const canvasRect = modalCanvas.getBoundingClientRect();
        const width = canvasRect.width - 40; // Account for padding
        const height = canvasRect.height - 40;
        
        console.log('Modal canvas dimensions:', width, height);

        // Use original network data but with fresh random positions
        const modalNodes = this.experienceNetworkData.nodes.map(d => ({
            ...d,
            x: Math.random() * width,
            y: Math.random() * height
        }));

        // Create fresh links with string IDs to avoid object reference issues
        const modalLinks = this.experienceNetworkData.links.map(d => ({
            source: d.source.id || d.source,
            target: d.target.id || d.target,
            type: d.type,
            sharedType: d.sharedType
        }));

        // Create zoom behavior
        this.modalZoom = d3.zoom()
            .scaleExtent([0.1, 10])
            .on('zoom', (event) => {
                g.attr('transform', event.transform);
            });

        svg.call(this.modalZoom);

        // Create a group for all network elements
        const g = svg.append('g');

        // Stop any existing simulation first
        const modalSimulation = d3.forceSimulation()
            .stop();

        // Set up the simulation with the nodes
        modalSimulation.nodes(modalNodes);
        
        // Add forces one by one
        modalSimulation
            .force('link', d3.forceLink(modalLinks).id(d => d.id).distance(d => 
                d.type === 'user-experience' ? 120 : 150
            ).strength(0.5))
            .force('charge', d3.forceManyBody().strength(-400))
            .force('center', d3.forceCenter(width / 2, height / 2))
            .force('collision', d3.forceCollide().radius(35).strength(1))
            .force('x', d3.forceX(width / 2).strength(0.05))
            .force('y', d3.forceY(height / 2).strength(0.05));

        // Create invisible thick lines for better click detection
        const linkClickTarget = g.append('g')
            .selectAll('line')
            .data(modalLinks)
            .enter().append('line')
            .attr('class', d => `link-target ${d.type}`)
            .attr('stroke', 'transparent')
            .attr('stroke-width', 12)
            .style('cursor', 'pointer')
            .on('click', (event, d) => {
                event.stopPropagation();
                this.showRelationshipInfo(d, 'experience');
            });
        
        // Create visible links
        const link = g.append('g')
            .selectAll('line')
            .data(modalLinks)
            .enter().append('line')
            .attr('class', d => `link ${d.type}`)
            .attr('stroke', d => {
                switch(d.type) {
                    case 'user-to-experience': return '#666';
                    case 'shared-experience': return '#4CAF50';
                    default: return '#999';
                }
            })
            .attr('stroke-width', d => {
                if (d.type === 'shared-experience') return 4;
                return d.type === 'user-to-experience' ? 3 : 2;
            })
            .attr('stroke-dasharray', d => d.type === 'user-to-experience' ? '8,8' : 'none')
            .style('pointer-events', 'none');

        // Create nodes
        const node = g.append('g')
            .selectAll('circle')
            .data(modalNodes)
            .enter().append('circle')
            .attr('class', d => `node ${d.type}-node ${d.fake ? 'fake' : ''}`)
            .attr('r', d => d.type === 'user-experience' ? 22 : 18)
            .attr('fill', d => {
                if (d.fake) return '#ff4444';
                if (d.type === 'user-experience') return d.color;
                return '#2196F3'; // users
            })
            .style('cursor', 'pointer')
            .on('click', (event, d) => {
                // Clear edge highlights when clicking nodes
                this.clearEdgeHighlights();
                
                if (d.type === 'user-experience') {
                    // Toggle highlighting if clicking the same experience
                    if (this.selectedExperience && this.selectedExperience.id === d.id) {
                        this.clearModalHighlights();
                        this.selectedExperience = null;
                    } else {
                        this.showExperienceUsersDialog(d);
                        this.highlightModalExperienceNetwork(d);
                        this.selectedExperience = d;
                        this.selectedUser = null;
                    }
                } else {
                    // User node clicked - show user's experiences in dialog and highlight
                    if (this.selectedUser && this.selectedUser.id === d.id) {
                        this.clearModalHighlights();
                        this.selectedUser = null;
                    } else {
                        this.showUserExperiencesDialog(d);
                        this.highlightModalUserExperiences(d);
                        this.selectedUser = d;
                        this.selectedExperience = null;
                    }
                }
            })
            .call(d3.drag()
                .on('start', (event, d) => this.dragstarted(event, d, modalSimulation))
                .on('drag', (event, d) => this.dragged(event, d))
                .on('end', (event, d) => this.dragended(event, d, modalSimulation)));

        // Add labels (only for user nodes)
        const label = g.append('g')
            .selectAll('text')
            .data(modalNodes.filter(d => d.type === 'user'))
            .enter().append('text')
            .attr('class', 'label')
            .attr('text-anchor', 'middle')
            .attr('dy', '.35em')
            .attr('font-size', '12px')
            .attr('fill', 'white')
            .text(d => d.name.split(' ')[1]);

        modalSimulation.on('tick', () => {
            // Constrain nodes to viewport
            modalNodes.forEach(d => {
                const radius = d.type === 'user-experience' ? 25 : 20;
                d.x = Math.max(radius, Math.min(width - radius, d.x));
                d.y = Math.max(radius, Math.min(height - radius, d.y));
            });

            linkClickTarget
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);

            link
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);

            node
                .attr('cx', d => d.x)
                .attr('cy', d => d.y);

            label
                .attr('x', d => d.x)
                .attr('y', d => d.y);
        });

        // Add initial positions to nodes immediately - use full canvas
        modalNodes.forEach(d => {
            d.x = Math.random() * width;
            d.y = Math.random() * height;
        });

        // Set initial positions for visual elements
        node.attr('cx', d => d.x).attr('cy', d => d.y);
        label.attr('x', d => d.x).attr('y', d => d.y);

        // Force restart the simulation immediately
        modalSimulation.alphaTarget(0.3).restart();
        modalSimulation.alpha(1);
    }

    highlightModalExperienceNetwork(clickedExperience) {
        // Similar to regular highlighting but for modal
        this.clearModalHighlights();

        const relatedNodeIds = new Set();
        const relatedLinkIds = new Set();
        
        relatedNodeIds.add(clickedExperience.id);
        
        // Find all users connected to this experience
        this.experienceNetworkData.links.forEach(link => {
            if (link.type === 'user-to-experience') {
                if (link.target.id === clickedExperience.id || link.target === clickedExperience.id) {
                    relatedNodeIds.add(link.source.id || link.source);
                    relatedLinkIds.add(`${link.source.id || link.source}-${link.target.id || link.target}`);
                }
                if (link.source.id === clickedExperience.id || link.source === clickedExperience.id) {
                    relatedNodeIds.add(link.target.id || link.target);
                    relatedLinkIds.add(`${link.source.id || link.source}-${link.target.id || link.target}`);
                }
            }
        });

        // Find all other experiences of the same type
        this.experienceNetworkData.links.forEach(link => {
            if (link.type === 'shared-experience' && link.sharedType === clickedExperience.orgName) {
                relatedNodeIds.add(link.source.id || link.source);
                relatedNodeIds.add(link.target.id || link.target);
                relatedLinkIds.add(`${link.source.id || link.source}-${link.target.id || link.target}`);
                
                this.experienceNetworkData.links.forEach(userLink => {
                    if (userLink.type === 'user-to-experience') {
                        if (userLink.target.id === (link.source.id || link.source) || userLink.target === (link.source.id || link.source)) {
                            relatedNodeIds.add(userLink.source.id || userLink.source);
                            relatedLinkIds.add(`${userLink.source.id || userLink.source}-${userLink.target.id || userLink.target}`);
                        }
                        if (userLink.target.id === (link.target.id || link.target) || userLink.target === (link.target.id || link.target)) {
                            relatedNodeIds.add(userLink.source.id || userLink.source);
                            relatedLinkIds.add(`${userLink.source.id || userLink.source}-${userLink.target.id || userLink.target}`);
                        }
                    }
                });
            }
        });

        // Apply highlighting
        d3.select('#modal-svg').selectAll('.node')
            .style('opacity', d => relatedNodeIds.has(d.id) ? 1 : 0.2)
            .attr('stroke', d => relatedNodeIds.has(d.id) ? '#FFD700' : 'none')
            .attr('stroke-width', d => relatedNodeIds.has(d.id) ? 4 : 0);

        d3.select('#modal-svg').selectAll('.link')
            .style('opacity', d => {
                const linkId1 = `${d.source.id || d.source}-${d.target.id || d.target}`;
                const linkId2 = `${d.target.id || d.target}-${d.source.id || d.source}`;
                return relatedLinkIds.has(linkId1) || relatedLinkIds.has(linkId2) ? 1 : 0.1;
            });

        d3.select('#modal-svg').selectAll('.label')
            .style('opacity', d => relatedNodeIds.has(d.id) ? 1 : 0.3)
            .style('font-weight', d => relatedNodeIds.has(d.id) ? 'bold' : 'normal');
    }

    highlightModalUserExperiences(clickedUser) {
        // Similar to regular highlighting but for modal
        this.clearModalHighlights();

        const relatedNodeIds = new Set();
        const relatedLinkIds = new Set();
        
        relatedNodeIds.add(clickedUser.id);
        
        this.experienceNetworkData.links.forEach(link => {
            if (link.type === 'user-to-experience') {
                if (link.source.id === clickedUser.id || link.source === clickedUser.id) {
                    relatedNodeIds.add(link.target.id || link.target);
                    relatedLinkIds.add(`${link.source.id || link.source}-${link.target.id || link.target}`);
                }
                if (link.target.id === clickedUser.id || link.target === clickedUser.id) {
                    relatedNodeIds.add(link.source.id || link.source);
                    relatedLinkIds.add(`${link.source.id || link.source}-${link.target.id || link.target}`);
                }
            }
        });

        // Apply highlighting
        d3.select('#modal-svg').selectAll('.node')
            .style('opacity', d => relatedNodeIds.has(d.id) ? 1 : 0.2)
            .attr('stroke', d => relatedNodeIds.has(d.id) ? '#FFD700' : 'none')
            .attr('stroke-width', d => relatedNodeIds.has(d.id) ? 4 : 0);

        d3.select('#modal-svg').selectAll('.link')
            .style('opacity', d => {
                const linkId1 = `${d.source.id || d.source}-${d.target.id || d.target}`;
                const linkId2 = `${d.target.id || d.target}-${d.source.id || d.source}`;
                return relatedLinkIds.has(linkId1) || relatedLinkIds.has(linkId2) ? 1 : 0.1;
            });

        d3.select('#modal-svg').selectAll('.label')
            .style('opacity', d => relatedNodeIds.has(d.id) ? 1 : 0.3)
            .style('font-weight', d => relatedNodeIds.has(d.id) ? 'bold' : 'normal');
    }

    clearModalHighlights() {
        // Clear edge highlights first
        this.clearEdgeHighlights();
        
        d3.select('#modal-svg').selectAll('.node')
            .style('opacity', 1)
            .attr('stroke', 'none')
            .attr('stroke-width', 0);

        d3.select('#modal-svg').selectAll('.link')
            .style('opacity', d => {
                switch(d.type) {
                    case 'user-to-experience': return 0.7;
                    case 'shared-experience': return 0.9;
                    default: return 0.8;
                }
            });

        d3.select('#modal-svg').selectAll('.label')
            .style('opacity', 1)
            .style('font-weight', '500');
    }

    showRelationshipInfo(linkData, networkType) {
        // Clear any existing highlights
        this.clearEdgeHighlights();
        
        // Highlight the selected edge
        this.highlightEdge(linkData, networkType);
        this.selectedEdge = { data: linkData, type: networkType };
        
        // Get node information from the link
        let sourceNode, targetNode, relationshipText;
        
        if (networkType === 'user') {
            // Find the actual node objects
            sourceNode = this.userNetworkData.nodes.find(n => n.id === (linkData.source.id || linkData.source));
            targetNode = this.userNetworkData.nodes.find(n => n.id === (linkData.target.id || linkData.target));
            
            if (sourceNode && targetNode) {
                relationshipText = `${sourceNode.name} follows ${targetNode.name}`;
            }
        } else {
            // Experience network
            sourceNode = this.experienceNetworkData.nodes.find(n => n.id === (linkData.source.id || linkData.source));
            targetNode = this.experienceNetworkData.nodes.find(n => n.id === (linkData.target.id || linkData.target));
            
            if (sourceNode && targetNode) {
                if (linkData.type === 'shared-experience') {
                    // Two experience nodes connected - these are individual user experiences at the same organization
                    // sourceNode and targetNode are actually different users' experiences at the same organization
                    
                    // Get the users who own these experience nodes
                    const user1 = this.experienceNetworkData.nodes.find(n => n.id === sourceNode.userId);
                    const user2 = this.experienceNetworkData.nodes.find(n => n.id === targetNode.userId);
                    
                    if (user1 && user2) {
                        // Since they're connected via shared-experience, they're at the same organization
                        const orgName = sourceNode.orgName; // Both should have the same orgName
                        const experienceType = sourceNode.experienceType;
                        
                        if (user1.id === user2.id) {
                            // Same user (shouldn't happen, but just in case)
                            relationshipText = `${user1.name} has experience at ${orgName}`;
                        } else {
                            // Different users at same organization
                            relationshipText = `${user1.name} and ${user2.name} are ${this.getRelationshipType(experienceType)} at ${orgName}`;
                        }
                    } else {
                        // Fallback if users not found
                        relationshipText = `Shared ${sourceNode.experienceType} experience at ${sourceNode.orgName}`;
                    }
                } else if (linkData.type === 'user-to-experience') {
                    // User connected to experience
                    if (sourceNode.type === 'user') {
                        relationshipText = `${sourceNode.name} ${this.getParticipationVerb(targetNode.experienceType)} ${targetNode.orgName}`;
                    } else {
                        relationshipText = `${targetNode.name} ${this.getParticipationVerb(sourceNode.experienceType)} ${sourceNode.orgName}`;
                    }
                }
            }
        }
        
        if (relationshipText) {
            this.displayRelationshipPopup(relationshipText);
        }
    }

    getUsersForExperience(experienceId) {
        const users = [];
        this.experienceNetworkData.links.forEach(link => {
            if (link.type === 'user-to-experience') {
                if ((link.target.id || link.target) === experienceId) {
                    users.push(link.source.id || link.source);
                } else if ((link.source.id || link.source) === experienceId) {
                    users.push(link.target.id || link.target);
                }
            }
        });
        return users;
    }

    getRelationshipType(experienceType) {
        switch(experienceType) {
            case 'education': return 'schoolmates';
            case 'work': return 'colleagues';
            case 'event': return 'conference attendees';
            default: return 'connected through';
        }
    }

    getParticipationVerb(experienceType) {
        switch(experienceType) {
            case 'education': return 'studied at';
            case 'work': return 'worked at';
            case 'event': return 'attended';
            default: return 'participated in';
        }
    }

    getExperienceCategory(experienceType) {
        switch(experienceType) {
            case 'education': return 'institutions';
            case 'work': return 'companies';
            case 'event': return 'events';
            default: return 'experiences';
        }
    }

    displayRelationshipPopup(text) {
        // Remove any existing popup
        d3.select('body').select('.relationship-popup').remove();
        
        // Create popup
        const popup = d3.select('body')
            .append('div')
            .attr('class', 'relationship-popup')
            .style('position', 'fixed')
            .style('top', '50%')
            .style('left', '50%')
            .style('transform', 'translate(-50%, -50%)')
            .style('background', 'rgba(0, 0, 0, 0.9)')
            .style('color', 'white')
            .style('padding', '20px')
            .style('border-radius', '8px')
            .style('max-width', '400px')
            .style('text-align', 'center')
            .style('font-size', '16px')
            .style('z-index', '10000')
            .style('box-shadow', '0 4px 12px rgba(0, 0, 0, 0.3)')
            .text(text);
        
        // Add close functionality
        popup.append('div')
            .style('margin-top', '15px')
            .append('button')
            .style('background', '#4CAF50')
            .style('color', 'white')
            .style('border', 'none')
            .style('padding', '8px 16px')
            .style('border-radius', '4px')
            .style('cursor', 'pointer')
            .text('Close')
            .on('click', () => {
                popup.remove();
            });
        
        // Auto-close after 5 seconds
        setTimeout(() => {
            popup.remove();
        }, 5000);
    }

    highlightEdge(linkData, networkType) {
        const svgSelector = networkType === 'user' ? '#user-svg' : '#experience-svg';
        const modalSvgSelector = '#modal-svg';
        
        // Create a unique identifier for the edge
        const sourceId = linkData.source.id || linkData.source;
        const targetId = linkData.target.id || linkData.target;
        
        if (networkType === 'experience' && linkData.type === 'shared-experience') {
            // For shared-experience edges, highlight the complete relationship context
            this.highlightExperienceRelationship(sourceId, targetId);
        } else {
            // Standard edge highlighting
            // Highlight visible links in main view
            d3.select(svgSelector).selectAll('.link')
                .each(function(d) {
                    const linkSourceId = d.source.id || d.source;
                    const linkTargetId = d.target.id || d.target;
                    
                    if ((linkSourceId === sourceId && linkTargetId === targetId) ||
                        (linkSourceId === targetId && linkTargetId === sourceId)) {
                        d3.select(this)
                            .attr('stroke', '#FFD700')
                            .attr('stroke-width', d => {
                                if (networkType === 'user') return 5;
                                return d.type === 'shared-experience' ? 6 : 5;
                            })
                            .style('filter', 'drop-shadow(0 0 6px #FFD700)');
                    }
                });
            
            // Highlight visible links in modal view if modal is open and matches network type
            if (this.currentModalType === networkType) {
                d3.select(modalSvgSelector).selectAll('.link')
                    .each(function(d) {
                        const linkSourceId = d.source.id || d.source;
                        const linkTargetId = d.target.id || d.target;
                        
                        if ((linkSourceId === sourceId && linkTargetId === targetId) ||
                            (linkSourceId === targetId && linkTargetId === sourceId)) {
                            d3.select(this)
                                .attr('stroke', '#FFD700')
                                .attr('stroke-width', d => {
                                    if (networkType === 'user') return 6;
                                    return d.type === 'shared-experience' ? 7 : 6;
                                })
                                .style('filter', 'drop-shadow(0 0 6px #FFD700)');
                        }
                    });
            }
            
            // Also highlight connected nodes
            this.highlightConnectedNodes(sourceId, targetId, networkType);
        }
    }

    highlightConnectedNodes(sourceId, targetId, networkType) {
        const svgSelector = networkType === 'user' ? '#user-svg' : '#experience-svg';
        const modalSvgSelector = '#modal-svg';
        
        // Highlight connected nodes in main view
        d3.select(svgSelector).selectAll('.node')
            .each(function(d) {
                if (d.id === sourceId || d.id === targetId) {
                    d3.select(this)
                        .attr('stroke', '#FFD700')
                        .attr('stroke-width', 4)
                        .style('filter', 'drop-shadow(0 0 8px #FFD700)');
                }
            });
        
        // Highlight in modal view if open
        if (this.currentModalType === networkType) {
            d3.select(modalSvgSelector).selectAll('.node')
                .each(function(d) {
                    if (d.id === sourceId || d.id === targetId) {
                        d3.select(this)
                            .attr('stroke', '#FFD700')
                            .attr('stroke-width', 5)
                            .style('filter', 'drop-shadow(0 0 8px #FFD700)');
                    }
                });
        }
    }

    clearEdgeHighlights() {
        // Clear highlights from both networks and modal
        ['#user-svg', '#experience-svg', '#modal-svg'].forEach(selector => {
            // Reset links
            d3.select(selector).selectAll('.link')
                .attr('stroke', d => {
                    if (selector === '#user-svg') return '#999';
                    switch(d.type) {
                        case 'user-to-experience': return '#666';
                        case 'shared-experience': return '#4CAF50';
                        default: return '#999';
                    }
                })
                .attr('stroke-width', d => {
                    if (selector === '#user-svg') return selector === '#modal-svg' ? 3 : 2;
                    if (d.type === 'shared-experience') return selector === '#modal-svg' ? 4 : 3;
                    return d.type === 'user-to-experience' ? (selector === '#modal-svg' ? 3 : 2) : 1;
                })
                .style('filter', 'none')
                .style('opacity', d => {
                    if (selector === '#user-svg') return 1;
                    switch(d.type) {
                        case 'user-to-experience': return 0.7;
                        case 'shared-experience': return 0.9;
                        default: return 0.8;
                    }
                });
            
            // Reset nodes
            d3.select(selector).selectAll('.node')
                .attr('stroke', 'none')
                .attr('stroke-width', 0)
                .style('filter', 'none')
                .style('opacity', 1);
            
            // Reset labels
            d3.select(selector).selectAll('.label')
                .style('opacity', 1)
                .style('font-weight', selector === '#experience-svg' || selector === '#modal-svg' ? '500' : 'normal');
        });
        
        this.selectedEdge = null;
    }

    highlightExperienceRelationship(sourceExpId, targetExpId) {
        const svgSelector = '#experience-svg';
        const modalSvgSelector = '#modal-svg';
        
        // Find the experience nodes
        const sourceExpNode = this.experienceNetworkData.nodes.find(n => n.id === sourceExpId);
        const targetExpNode = this.experienceNetworkData.nodes.find(n => n.id === targetExpId);
        
        if (!sourceExpNode || !targetExpNode) return;
        
        // Get the users connected to these experiences
        const sourceUserId = sourceExpNode.userId;
        const targetUserId = targetExpNode.userId;
        
        // Collect all nodes and links to highlight
        const highlightNodeIds = new Set([sourceExpId, targetExpId, sourceUserId, targetUserId]);
        const highlightLinkIds = new Set();
        
        // Add the main shared-experience link
        highlightLinkIds.add(`${sourceExpId}-${targetExpId}`);
        highlightLinkIds.add(`${targetExpId}-${sourceExpId}`);
        
        // Find and add user-to-experience links
        this.experienceNetworkData.links.forEach(link => {
            if (link.type === 'user-to-experience') {
                const linkSourceId = link.source.id || link.source;
                const linkTargetId = link.target.id || link.target;
                
                if ((linkSourceId === sourceUserId && linkTargetId === sourceExpId) ||
                    (linkSourceId === sourceExpId && linkTargetId === sourceUserId) ||
                    (linkSourceId === targetUserId && linkTargetId === targetExpId) ||
                    (linkSourceId === targetExpId && linkTargetId === targetUserId)) {
                    highlightLinkIds.add(`${linkSourceId}-${linkTargetId}`);
                    highlightLinkIds.add(`${linkTargetId}-${linkSourceId}`);
                }
            }
        });
        
        // Apply highlighting to main view
        this.applyExperienceHighlighting(svgSelector, highlightNodeIds, highlightLinkIds);
        
        // Apply highlighting to modal view if open
        if (this.currentModalType === 'experience') {
            this.applyExperienceHighlighting(modalSvgSelector, highlightNodeIds, highlightLinkIds);
        }
    }

    applyExperienceHighlighting(svgSelector, highlightNodeIds, highlightLinkIds) {
        // Dim all nodes first
        d3.select(svgSelector).selectAll('.node')
            .style('opacity', d => highlightNodeIds.has(d.id) ? 1 : 0.3)
            .attr('stroke', d => highlightNodeIds.has(d.id) ? '#FFD700' : 'none')
            .attr('stroke-width', d => highlightNodeIds.has(d.id) ? 4 : 0)
            .style('filter', d => highlightNodeIds.has(d.id) ? 'drop-shadow(0 0 8px #FFD700)' : 'none');
        
        // Highlight selected links
        d3.select(svgSelector).selectAll('.link')
            .each(function(d) {
                const linkSourceId = d.source.id || d.source;
                const linkTargetId = d.target.id || d.target;
                const linkId1 = `${linkSourceId}-${linkTargetId}`;
                const linkId2 = `${linkTargetId}-${linkSourceId}`;
                
                if (highlightLinkIds.has(linkId1) || highlightLinkIds.has(linkId2)) {
                    d3.select(this)
                        .attr('stroke', '#FFD700')
                        .attr('stroke-width', d => {
                            return d.type === 'shared-experience' ? 6 : 4;
                        })
                        .style('filter', 'drop-shadow(0 0 6px #FFD700)')
                        .style('opacity', 1);
                } else {
                    d3.select(this).style('opacity', 0.2);
                }
            });
        
        // Highlight labels for highlighted nodes
        d3.select(svgSelector).selectAll('.label')
            .style('opacity', d => highlightNodeIds.has(d.id) ? 1 : 0.3)
            .style('font-weight', d => highlightNodeIds.has(d.id) ? 'bold' : 'normal');
    }

    showUserExperiencesDialog(userNode) {
        // Find all experiences for this user
        const userExperiences = [];
        
        // Look through all links to find user-to-experience connections
        this.experienceNetworkData.links.forEach(link => {
            if (link.type === 'user-to-experience') {
                const linkSourceId = link.source.id || link.source;
                const linkTargetId = link.target.id || link.target;
                
                let experienceNode = null;
                if (linkSourceId === userNode.id) {
                    // User is source, experience is target
                    experienceNode = this.experienceNetworkData.nodes.find(n => n.id === linkTargetId);
                } else if (linkTargetId === userNode.id) {
                    // User is target, experience is source
                    experienceNode = this.experienceNetworkData.nodes.find(n => n.id === linkSourceId);
                }
                
                if (experienceNode && experienceNode.type === 'user-experience') {
                    userExperiences.push(experienceNode);
                }
            }
        });
        
        // Create the dialog content
        let dialogContent = `<strong>${userNode.name}'s Experiences:</strong><br><br>`;
        
        if (userExperiences.length === 0) {
            dialogContent += "No experiences found.";
        } else {
            // Group experiences by type
            const experiencesByType = {};
            userExperiences.forEach(exp => {
                if (!experiencesByType[exp.experienceType]) {
                    experiencesByType[exp.experienceType] = [];
                }
                experiencesByType[exp.experienceType].push(exp);
            });
            
            // Format each type
            Object.keys(experiencesByType).forEach(type => {
                const experiences = experiencesByType[type];
                const verb = this.getParticipationVerb(type);
                
                experiences.forEach(exp => {
                    dialogContent += `• ${this.capitalizeFirst(verb)} ${exp.orgName}<br>`;
                });
            });
        }
        
        this.displayExperienceDialog(dialogContent);
    }

    capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    displayExperienceDialog(content) {
        // Remove any existing dialog
        d3.select('body').select('.experience-dialog').remove();
        
        // Create dialog
        const dialog = d3.select('body')
            .append('div')
            .attr('class', 'experience-dialog')
            .style('position', 'fixed')
            .style('top', '50%')
            .style('left', '50%')
            .style('transform', 'translate(-50%, -50%)')
            .style('background', 'white')
            .style('color', '#333')
            .style('padding', '25px')
            .style('border-radius', '12px')
            .style('max-width', '400px')
            .style('min-width', '300px')
            .style('text-align', 'left')
            .style('font-size', '16px')
            .style('line-height', '1.5')
            .style('z-index', '10000')
            .style('box-shadow', '0 8px 32px rgba(0, 0, 0, 0.3)')
            .style('border', '2px solid #4CAF50')
            .html(content);
        
        // Add close button
        dialog.append('div')
            .style('margin-top', '20px')
            .style('text-align', 'center')
            .append('button')
            .style('background', '#4CAF50')
            .style('color', 'white')
            .style('border', 'none')
            .style('padding', '10px 20px')
            .style('border-radius', '6px')
            .style('cursor', 'pointer')
            .style('font-size', '14px')
            .text('Close')
            .on('click', () => {
                dialog.remove();
            });
        
        // Auto-close after 8 seconds
        setTimeout(() => {
            if (dialog.node()) {
                dialog.remove();
            }
        }, 8000);
    }

    showExperienceUsersDialog(experienceNode) {
        // Find all users connected to this experience
        const connectedUsers = [];
        
        // Look through all links to find user-to-experience connections
        this.experienceNetworkData.links.forEach(link => {
            if (link.type === 'user-to-experience') {
                const linkSourceId = link.source.id || link.source;
                const linkTargetId = link.target.id || link.target;
                
                let userNode = null;
                if (linkSourceId === experienceNode.id) {
                    // Experience is source, user is target
                    userNode = this.experienceNetworkData.nodes.find(n => n.id === linkTargetId);
                } else if (linkTargetId === experienceNode.id) {
                    // Experience is target, user is source
                    userNode = this.experienceNetworkData.nodes.find(n => n.id === linkSourceId);
                }
                
                if (userNode && userNode.type === 'user') {
                    connectedUsers.push(userNode);
                }
            }
        });
        
        // Also find users connected to other experiences of the same organization
        const sameOrgUsers = [];
        this.experienceNetworkData.nodes.forEach(node => {
            if (node.type === 'user-experience' && 
                node.orgName === experienceNode.orgName && 
                node.experienceType === experienceNode.experienceType &&
                node.id !== experienceNode.id) {
                
                // Find users connected to this same-org experience
                this.experienceNetworkData.links.forEach(link => {
                    if (link.type === 'user-to-experience') {
                        const linkSourceId = link.source.id || link.source;
                        const linkTargetId = link.target.id || link.target;
                        
                        let userNode = null;
                        if (linkSourceId === node.id) {
                            userNode = this.experienceNetworkData.nodes.find(n => n.id === linkTargetId);
                        } else if (linkTargetId === node.id) {
                            userNode = this.experienceNetworkData.nodes.find(n => n.id === linkSourceId);
                        }
                        
                        if (userNode && userNode.type === 'user') {
                            // Check if not already in connectedUsers
                            if (!connectedUsers.find(u => u.id === userNode.id) && 
                                !sameOrgUsers.find(u => u.id === userNode.id)) {
                                sameOrgUsers.push(userNode);
                            }
                        }
                    }
                });
            }
        });
        
        // Combine all users
        const allUsers = [...connectedUsers, ...sameOrgUsers];
        
        // Create the dialog content
        let dialogContent = '';
        
        if (allUsers.length === 0) {
            dialogContent = `<strong>No users found for ${experienceNode.orgName}</strong>`;
        } else if (allUsers.length === 1) {
            const verb = this.getParticipationVerb(experienceNode.experienceType);
            dialogContent = `<strong>${allUsers[0].name} ${verb} ${experienceNode.orgName}</strong>`;
        } else {
            // Multiple users - create proper grammar
            const userNames = allUsers.map(u => u.name);
            const verb = this.getParticipationVerb(experienceNode.experienceType);
            const lastUser = userNames.pop();
            const relationship = this.getRelationshipType(experienceNode.experienceType);
            
            if (userNames.length === 1) {
                dialogContent = `<strong>${userNames[0]} and ${lastUser} both ${verb} ${experienceNode.orgName}</strong><br><br>`;
                dialogContent += `They are ${relationship}.`;
            } else {
                dialogContent = `<strong>${userNames.join(', ')}, and ${lastUser} all ${verb} ${experienceNode.orgName}</strong><br><br>`;
                dialogContent += `They are ${relationship}.`;
            }
        }
        
        this.displayExperienceDialog(dialogContent);
    }

    // Drag functions
    dragstarted(event, d, simulation) {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
    }

    dragged(event, d) {
        d.fx = event.x;
        d.fy = event.y;
    }

    dragended(event, d, simulation) {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
    }

    // Experience linking demo methods
    async verifyExperienceLink() {
        const user1Data = this.collectUserExperience(1);
        const user2Data = this.collectUserExperience(2);

        if (!this.validateExperienceData(user1Data) || !this.validateExperienceData(user2Data)) {
            this.showError('Please fill in all required fields for both experiences.');
            return;
        }

        this.showLoading();

        try {
            const verification = await this.callClaudeAPI(user1Data, user2Data);
            this.displayVerificationResult(verification);
        } catch (error) {
            this.showError('Error verifying experiences: ' + error.message);
        } finally {
            this.hideLoading();
        }
    }

    collectUserExperience(userNumber) {
        return {
            organization: document.getElementById(`user${userNumber}-org`).value.trim(),
            startDate: document.getElementById(`user${userNumber}-start`).value,
            endDate: document.getElementById(`user${userNumber}-end`).value,
            role: document.getElementById(`user${userNumber}-role`).value.trim()
        };
    }

    validateExperienceData(data) {
        return data.organization && data.startDate && data.endDate && data.role;
    }

    async callClaudeAPI(user1Data, user2Data) {
        // Simulated rule-based verification (no actual API call)
        return this.simulateRuleBasedVerification(user1Data, user2Data);
    }
    
    simulateRuleBasedVerification(user1Data, user2Data) {

        // Simulate Claude API call with realistic logic
        return this.simulateClaudeResponse(user1Data, user2Data);
    }

    simulateClaudeResponse(user1Data, user2Data) {
        return new Promise((resolve) => {
            setTimeout(() => {
                // Check if organizations match (case insensitive)
                const org1 = user1Data.organization.toLowerCase().trim();
                const org2 = user2Data.organization.toLowerCase().trim();
                const organizationsMatch = org1 === org2;

                // Check date overlap
                const start1 = new Date(user1Data.startDate);
                const end1 = new Date(user1Data.endDate);
                const start2 = new Date(user2Data.startDate);
                const end2 = new Date(user2Data.endDate);

                const hasOverlap = start1 <= end2 && start2 <= end1;

                let canLink = organizationsMatch && hasOverlap;
                let reasoning = '';
                let confidence = 'High';

                if (organizationsMatch && hasOverlap) {
                    reasoning = `YES, these experiences can be linked. Both users were at ${user1Data.organization} during overlapping time periods. User 1 was there from ${user1Data.startDate} to ${user1Data.endDate} as a ${user1Data.role}, while User 2 was there from ${user2Data.startDate} to ${user2Data.endDate} as a ${user2Data.role}. The overlapping period suggests they could have known each other or worked in the same environment.`;
                } else if (organizationsMatch && !hasOverlap) {
                    canLink = false;
                    reasoning = `NO, while both users were at ${user1Data.organization}, their time periods did not overlap. User 1 was there from ${user1Data.startDate} to ${user1Data.endDate}, while User 2 was there from ${user2Data.startDate} to ${user2Data.endDate}. Without temporal overlap, they likely did not have direct interaction during their experiences at this organization.`;
                } else if (!organizationsMatch) {
                    canLink = false;
                    reasoning = `NO, these experiences cannot be linked as they are from different organizations. User 1 was at "${user1Data.organization}" while User 2 was at "${user2Data.organization}". For experiences to be linkable, they must be from the same organization with overlapping time periods.`;
                }

                // Add some variability for similar but not identical organization names
                if (!organizationsMatch) {
                    const similarity = this.calculateStringSimilarity(org1, org2);
                    if (similarity > 0.8) {
                        confidence = 'Medium';
                        reasoning += ` Note: The organization names are very similar (${Math.round(similarity * 100)}% similarity), which might indicate they are the same organization with different naming conventions or departments.`;
                    }
                }

                resolve({
                    canLink,
                    reasoning,
                    confidence
                });
            }, 1500); // Simulate API delay
        });
    }

    calculateStringSimilarity(str1, str2) {
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        
        if (longer.length === 0) return 1.0;
        
        const distance = this.levenshteinDistance(longer, shorter);
        return (longer.length - distance) / longer.length;
    }

    levenshteinDistance(str1, str2) {
        const matrix = [];
        
        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }
        
        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }
        
        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }
        
        return matrix[str2.length][str1.length];
    }

    showLoading() {
        const button = document.getElementById('verify-rule-based');
        button.disabled = true;
        button.innerHTML = '<span class="loading"><span class="spinner"></span>Verifying...</span>';
    }

    hideLoading() {
        const button = document.getElementById('verify-rule-based');
        button.disabled = false;
        button.innerHTML = 'Verify with Rules';
    }

    displayVerificationResult(result) {
        const resultDiv = document.getElementById('verification-result');
        const contentDiv = document.getElementById('result-content');
        
        // Clear previous classes
        resultDiv.className = 'verification-result';
        
        // Add appropriate class based on result
        if (result.canLink) {
            resultDiv.classList.add('can-link');
        } else {
            resultDiv.classList.add('cannot-link');
        }
        
        // Update content
        const decision = result.canLink ? 'CAN BE LINKED' : 'CANNOT BE LINKED';
        const icon = result.canLink ? '✅' : '❌';
        
        contentDiv.innerHTML = `
            <div style="text-align: center; margin-bottom: 1rem;">
                <span style="font-size: 2rem;">${icon}</span>
                <div style="font-size: 1.2rem; font-weight: bold; color: ${result.canLink ? '#4CAF50' : '#f44336'}; margin-top: 0.5rem;">
                    ${decision}
                </div>
                <div style="font-size: 0.9rem; color: #666; margin-top: 0.25rem;">
                    Confidence: ${result.confidence}
                </div>
            </div>
            <div style="background: #f8f9fa; padding: 1rem; border-radius: 6px; border-left: 4px solid ${result.canLink ? '#4CAF50' : '#f44336'};">
                <strong>Reasoning:</strong><br>
                ${result.reasoning}
            </div>
        `;
        
        // Show the result
        resultDiv.style.display = 'block';
        
        // Scroll to result
        resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    showError(message) {
        const resultDiv = document.getElementById('verification-result');
        const contentDiv = document.getElementById('result-content');
        
        resultDiv.className = 'verification-result cannot-link';
        contentDiv.innerHTML = `
            <div style="text-align: center; margin-bottom: 1rem;">
                <span style="font-size: 2rem;">⚠️</span>
                <div style="font-size: 1.2rem; font-weight: bold; color: #f44336; margin-top: 0.5rem;">
                    ERROR
                </div>
            </div>
            <div style="background: #fff5f5; padding: 1rem; border-radius: 6px; border-left: 4px solid #f44336;">
                ${message}
            </div>
        `;
        
        resultDiv.style.display = 'block';
        resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    clearDemoForm() {
        // Clear all input fields including details
        ['user1-org', 'user1-start', 'user1-end', 'user1-role', 'user1-details',
         'user2-org', 'user2-start', 'user2-end', 'user2-role', 'user2-details'].forEach(id => {
            document.getElementById(id).value = '';
        });
        
        // Hide result
        document.getElementById('verification-result').style.display = 'none';
        
        // Reset button
        this.hideLoading();
    }

    loadSampleData() {
        // Sample data showing experiences that CAN be linked (same org, overlapping dates)
        document.getElementById('user1-org').value = 'Stanford University';
        document.getElementById('user1-start').value = '2020-09-01';
        document.getElementById('user1-end').value = '2024-06-15';
        document.getElementById('user1-role').value = 'Computer Science Student';

        document.getElementById('user2-org').value = 'Stanford University';
        document.getElementById('user2-start').value = '2021-09-01';
        document.getElementById('user2-end').value = '2025-06-15';
        document.getElementById('user2-role').value = 'Physics Student';

        // Hide any existing results
        document.getElementById('verification-result').style.display = 'none';
    }

    // LLM API Demo methods
    handleProviderChange() {
        const provider = document.getElementById('api-provider').value;
        const customEndpointGroup = document.getElementById('custom-endpoint-group');
        
        if (provider === 'custom') {
            customEndpointGroup.style.display = 'block';
        } else {
            customEndpointGroup.style.display = 'none';
        }
    }

    loadLLMSampleData() {
        // Sample data for LLM demo
        document.getElementById('llm-user1-org').value = 'MIT';
        document.getElementById('llm-user1-start').value = '2019-09-01';
        document.getElementById('llm-user1-end').value = '2023-06-15';
        document.getElementById('llm-user1-role').value = 'Computer Science PhD Student';
        document.getElementById('llm-user1-details').value = 'Worked on machine learning research in the CSAIL lab, focusing on natural language processing and neural networks.';

        document.getElementById('llm-user2-org').value = 'Massachusetts Institute of Technology';
        document.getElementById('llm-user2-start').value = '2020-01-15';
        document.getElementById('llm-user2-end').value = '2024-12-20';
        document.getElementById('llm-user2-role').value = 'Research Assistant';
        document.getElementById('llm-user2-details').value = 'Assisted with AI research projects, particularly in computer vision and deep learning applications.';

        // Hide any existing results
        document.getElementById('llm-verification-result').style.display = 'none';
    }

    generateCopyablePrompt() {
        // Collect data from the unified form
        const user1Data = {
            organization: document.getElementById('user1-org').value.trim(),
            startDate: document.getElementById('user1-start').value,
            endDate: document.getElementById('user1-end').value,
            role: document.getElementById('user1-role').value.trim(),
            details: document.getElementById('user1-details').value.trim()
        };
        
        const user2Data = {
            organization: document.getElementById('user2-org').value.trim(),
            startDate: document.getElementById('user2-start').value,
            endDate: document.getElementById('user2-end').value,
            role: document.getElementById('user2-role').value.trim(),
            details: document.getElementById('user2-details').value.trim()
        };
        
        if (!user1Data.organization || !user1Data.startDate || !user1Data.endDate || !user1Data.role ||
            !user2Data.organization || !user2Data.startDate || !user2Data.endDate || !user2Data.role) {
            this.showError('Please fill in all required fields for both experiences before generating the prompt.');
            return;
        }
        
        const prompt = this.buildChatbotPrompt(user1Data, user2Data);
        this.displayGeneratedPrompt(prompt);
    }

    buildChatbotPrompt(user1Data, user2Data) {
        return `You are an expert AI assistant analyzing professional and academic experiences to determine if two users could have known each other or worked together based on their experiences.

Please analyze these two experiences and determine if they can be linked:

**User 1 Experience:**
- Organization: ${user1Data.organization}
- Start Date: ${user1Data.startDate}
- End Date: ${user1Data.endDate}  
- Role/Position: ${user1Data.role}
- Additional Details: ${user1Data.details || 'None provided'}

**User 2 Experience:**
- Organization: ${user2Data.organization}
- Start Date: ${user2Data.startDate}
- End Date: ${user2Data.endDate}
- Role/Position: ${user2Data.role}
- Additional Details: ${user2Data.details || 'None provided'}

**Analysis Criteria:**
1. Do these experiences represent the same organization (considering different naming conventions, abbreviations, or departments)?
2. Do the time periods overlap, meaning both users were there during the same time?
3. Based on their roles and details, is it likely they could have interacted?

**Please provide your analysis in this format:**

🔍 **EXPERIENCE LINKING ANALYSIS**

✅/❌ **Can Link:** [YES/NO]
📊 **Confidence Level:** [High/Medium/Low]

📋 **Detailed Analysis:**
- **Organization Match:** [Your analysis of whether the organizations are the same]
- **Time Overlap:** [Analysis of whether the time periods overlap]
- **Interaction Likelihood:** [Assessment of whether they likely interacted based on roles and context]

🎯 **Overall Reasoning:**
[Provide a comprehensive explanation of your decision, considering all factors]

**Additional Insights:**
[Any other relevant observations about the connection potential]`;
    }

    displayGeneratedPrompt(prompt) {
        const resultDiv = document.getElementById('verification-result');
        const contentDiv = document.getElementById('result-content');
        
        resultDiv.className = 'verification-result llm-verification-result';
        
        contentDiv.innerHTML = `
            <div style="text-align: center; margin-bottom: 1rem;">
                <span style="font-size: 2rem;">📋</span>
                <div style="font-size: 1.2rem; font-weight: bold; color: #9C27B0; margin-top: 0.5rem;">
                    PROMPT GENERATED
                </div>
                <div style="font-size: 0.9rem; color: #666; margin-top: 0.25rem;">
                    Copy and paste this prompt into any AI chatbot
                </div>
            </div>
            
            <div style="background: #f8f9fa; padding: 1rem; border-radius: 6px; border-left: 4px solid #9C27B0; margin-bottom: 1rem;">
                <div style="display: flex; justify-content: between; align-items: center; margin-bottom: 0.5rem;">
                    <strong>Generated Prompt:</strong>
                    <button onclick="navigator.clipboard.writeText(\`${prompt.replace(/`/g, '\\`').replace(/\$/g, '\\$')}\`).then(() => alert('Prompt copied to clipboard!')).catch(() => alert('Please manually copy the prompt'))" style="background: #9C27B0; color: white; border: none; padding: 5px 10px; border-radius: 3px; cursor: pointer; font-size: 0.8rem; margin-left: 1rem;">📋 Copy</button>
                </div>
                <textarea readonly style="width: 100%; height: 300px; font-family: monospace; font-size: 0.9rem; border: 1px solid #ddd; border-radius: 4px; padding: 0.5rem; background: white; resize: vertical;">${prompt}</textarea>
            </div>
            
            <div style="background: #e8f5e8; padding: 1rem; border-radius: 6px; border-left: 4px solid #4CAF50;">
                <strong>How to Use:</strong><br>
                1. Click the "📋 Copy" button or manually select and copy the prompt above<br>
                2. Open your preferred AI chatbot (ChatGPT, Claude, Bard, etc.)<br>
                3. Paste the prompt and send it<br>
                4. Get your AI-powered experience linking analysis!<br><br>
                <strong>Recommended Chatbots:</strong><br>
                • <a href="https://chat.openai.com" target="_blank">ChatGPT</a><br>
                • <a href="https://claude.ai" target="_blank">Claude</a><br>
                • <a href="https://bard.google.com" target="_blank">Google Bard</a>
            </div>
        `;
        
        // Show the result
        resultDiv.style.display = 'block';
        resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    async testAPIConnection() {
        const apiKey = document.getElementById('api-key').value.trim();
        const provider = document.getElementById('api-provider').value;
        
        if (!apiKey) {
            this.showLLMError('Please enter your API key to test the connection.');
            return;
        }

        this.showLLMLoading('Testing API connection...');

        try {
            const testResult = await this.performAPIConnectionTest(apiKey, provider);
            this.displayConnectionTestResult(testResult);
        } catch (error) {
            console.error('API Connection Test Error:', error);
            this.showLLMError('Connection test failed: ' + error.message);
        } finally {
            this.hideLLMLoading();
        }
    }

    async performAPIConnectionTest(apiKey, provider) {
        const testPrompt = 'Hello! Please respond with "API connection successful" if you receive this message.';
        
        console.log('Testing API connection...');
        
        // Try proxy server first (for CORS bypass)
        try {
            console.log('Attempting connection via proxy server...');
            const proxyResponse = await fetch('http://localhost:3001/api/claude', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    apiKey: apiKey,
                    prompt: testPrompt
                })
            });

            console.log('Proxy response status:', proxyResponse.status);

            if (proxyResponse.ok) {
                const data = await proxyResponse.json();
                console.log('Success via proxy:', data);
                
                return {
                    success: true,
                    provider: provider,
                    model: 'claude-3-haiku-20240307',
                    response: data.content[0].text,
                    rawResponse: data,
                    method: 'proxy'
                };
            } else {
                const errorData = await proxyResponse.text();
                let errorMessage = `Proxy API request failed (${proxyResponse.status}): ${errorData}`;
                
                // Parse error response for better user messaging
                try {
                    const errorObj = JSON.parse(errorData);
                    if (errorObj.error && errorObj.error.type === 'authentication_error') {
                        errorMessage = 'Invalid API key. Please check that your Claude API key is correct and active.';
                    } else if (errorObj.error && errorObj.error.message) {
                        errorMessage = `Claude API Error: ${errorObj.error.message}`;
                    }
                } catch (parseError) {
                    // Keep original error message
                }
                
                throw new Error(errorMessage);
            }
        } catch (proxyError) {
            console.log('Proxy method failed:', proxyError.message);
            
            // Fallback to direct API call (will likely fail due to CORS)
            console.log('Attempting direct API call...');
            return this.performDirectAPICall(apiKey, provider, testPrompt);
        }
    }

    async performDirectAPICall(apiKey, provider, testPrompt) {
        const apiConfig = this.getAPIConfig(provider);
        const requestBody = this.buildRequestBody(testPrompt, apiConfig);
        
        console.log('Testing API with config:', apiConfig);
        console.log('Request body:', requestBody);
        
        // Build headers object carefully to avoid encoding issues
        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        };
        
        // Add provider-specific headers
        if (provider === 'anthropic') {
            headers['anthropic-version'] = '2023-06-01';
        }
        
        console.log('Headers being sent:', headers);
        
        const response = await fetch(apiConfig.endpoint, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(requestBody)
        });

        console.log('Response status:', response.status);
        console.log('Response headers:', Object.fromEntries(response.headers.entries()));

        if (!response.ok) {
            const errorData = await response.text();
            console.log('Error response:', errorData);
            throw new Error(`API request failed (${response.status}): ${errorData}`);
        }

        const data = await response.json();
        console.log('Success response:', data);
        
        const parsedResponse = this.parseAPIResponse(data, apiConfig);
        
        return {
            success: true,
            provider: provider,
            model: apiConfig.model,
            response: parsedResponse,
            rawResponse: data,
            method: 'direct'
        };
    }

    displayConnectionTestResult(result) {
        const resultDiv = document.getElementById('llm-verification-result');
        const contentDiv = document.getElementById('llm-result-content');
        
        resultDiv.className = 'verification-result llm-verification-result can-link';
        
        contentDiv.innerHTML = `
            <div style="text-align: center; margin-bottom: 1rem;">
                <span style="font-size: 2rem;">✅</span>
                <div style="font-size: 1.2rem; font-weight: bold; color: #7B1FA2; margin-top: 0.5rem;">
                    API CONNECTION SUCCESSFUL
                </div>
                <div style="font-size: 0.9rem; color: #666; margin-top: 0.25rem;">
                    Provider: ${result.provider.toUpperCase()} | Model: ${result.model} | Method: ${result.method || 'unknown'}
                </div>
            </div>
            
            <div style="background: #f8f9fa; padding: 1rem; border-radius: 6px; border-left: 4px solid #9C27B0; margin-bottom: 1rem;">
                <strong>Test Response:</strong><br>
                ${typeof result.response === 'string' ? result.response : result.response.reasoning || 'API responded successfully'}
            </div>
            
            <div style="background: #f0f2ff; padding: 1rem; border-radius: 6px; font-size: 0.8rem;">
                <strong>Debug Info:</strong><br>
                <code>${JSON.stringify(result.rawResponse, null, 2)}</code>
            </div>
        `;
        
        resultDiv.style.display = 'block';
        resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    async verifyWithRealLLM() {
        const apiKey = document.getElementById('api-key').value.trim();
        const provider = document.getElementById('api-provider').value;
        
        if (!apiKey) {
            this.showLLMError('Please enter your API key to proceed.');
            return;
        }

        const user1Data = this.collectLLMUserExperience(1);
        const user2Data = this.collectLLMUserExperience(2);

        if (!this.validateLLMExperienceData(user1Data) || !this.validateLLMExperienceData(user2Data)) {
            this.showLLMError('Please fill in all required fields for both experiences.');
            return;
        }

        this.showLLMLoading();

        try {
            const verification = await this.callRealLLMAPI(user1Data, user2Data, apiKey, provider);
            this.displayLLMVerificationResult(verification);
        } catch (error) {
            console.error('LLM API Error:', error);
            this.showLLMError('Error calling LLM API: ' + error.message);
        } finally {
            this.hideLLMLoading();
        }
    }

    collectLLMUserExperience(userNumber) {
        return {
            organization: document.getElementById(`llm-user${userNumber}-org`).value.trim(),
            startDate: document.getElementById(`llm-user${userNumber}-start`).value,
            endDate: document.getElementById(`llm-user${userNumber}-end`).value,
            role: document.getElementById(`llm-user${userNumber}-role`).value.trim(),
            details: document.getElementById(`llm-user${userNumber}-details`).value.trim()
        };
    }

    validateLLMExperienceData(data) {
        return data.organization && data.startDate && data.endDate && data.role;
    }

    async callRealLLMAPI(user1Data, user2Data, apiKey, provider) {
        const prompt = `You are an expert AI assistant analyzing professional and academic experiences to determine if two users could have known each other or worked together based on their experiences.

Please analyze these two experiences and determine if they can be linked:

**User 1 Experience:**
- Organization: ${user1Data.organization}
- Start Date: ${user1Data.startDate}
- End Date: ${user1Data.endDate}  
- Role/Position: ${user1Data.role}
- Additional Details: ${user1Data.details || 'None provided'}

**User 2 Experience:**
- Organization: ${user2Data.organization}
- Start Date: ${user2Data.startDate}
- End Date: ${user2Data.endDate}
- Role/Position: ${user2Data.role}
- Additional Details: ${user2Data.details || 'None provided'}

**Analysis Criteria:**
1. Do these experiences represent the same organization (considering different naming conventions, abbreviations, or departments)?
2. Do the time periods overlap, meaning both users were there during the same time?
3. Based on their roles and details, is it likely they could have interacted?

Please respond in JSON format:
{
    "canLink": true/false,
    "confidence": "High/Medium/Low",
    "reasoning": "Detailed explanation of your analysis",
    "organizationMatch": "Explanation of whether organizations match",
    "timeOverlap": "Analysis of time period overlap", 
    "interactionLikelihood": "Assessment of whether they likely interacted"
}`;

        // Try proxy server first (for CORS bypass)
        try {
            console.log('Using proxy server for full API call...');
            const proxyResponse = await fetch('http://localhost:3001/api/claude', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    apiKey: apiKey,
                    prompt: prompt
                })
            });

            if (proxyResponse.ok) {
                const data = await proxyResponse.json();
                const responseText = data.content[0].text;
                
                // Try to parse as JSON
                try {
                    return JSON.parse(responseText);
                } catch (parseError) {
                    // If not valid JSON, create structured response
                    return {
                        canLink: responseText.toLowerCase().includes('true') || responseText.toLowerCase().includes('yes'),
                        confidence: 'Medium',
                        reasoning: responseText,
                        organizationMatch: 'See reasoning above',
                        timeOverlap: 'See reasoning above',
                        interactionLikelihood: 'See reasoning above'
                    };
                }
            } else {
                const errorData = await proxyResponse.text();
                throw new Error(`Proxy API request failed (${proxyResponse.status}): ${errorData}`);
            }
        } catch (proxyError) {
            console.log('Proxy method failed, attempting direct call:', proxyError.message);
            
            // Fallback to direct API call
            const apiConfig = this.getAPIConfig(provider);
            const requestBody = this.buildRequestBody(prompt, apiConfig);
            
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            };
            
            if (provider === 'anthropic') {
                headers['anthropic-version'] = '2023-06-01';
            }
            
            const response = await fetch(apiConfig.endpoint, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(`API request failed (${response.status}): ${errorData}`);
            }

            const data = await response.json();
            return this.parseAPIResponse(data, apiConfig);
        }
    }

    getAPIConfig(provider) {
        const configs = {
            openai: {
                endpoint: 'https://api.openai.com/v1/chat/completions',
                model: 'gpt-3.5-turbo',
                headers: {},
                responseKey: 'choices[0].message.content'
            },
            anthropic: {
                endpoint: 'https://api.anthropic.com/v1/messages',
                model: 'claude-3-haiku-20240307',
                headers: {
                    'anthropic-version': '2023-06-01'
                },
                responseKey: 'content[0].text'
            },
            cohere: {
                endpoint: 'https://api.cohere.ai/v1/chat',
                model: 'command',
                headers: {},
                responseKey: 'text'
            },
            custom: {
                endpoint: document.getElementById('custom-endpoint').value,
                model: 'custom',
                headers: {},
                responseKey: 'choices[0].message.content' // Default to OpenAI format
            }
        };
        
        return configs[provider] || configs.openai;
    }

    buildRequestBody(prompt, config) {
        switch (config.model) {
            case 'claude-3-haiku-20240307':
                return {
                    model: config.model,
                    max_tokens: 1000,
                    messages: [
                        {
                            role: 'user',
                            content: prompt
                        }
                    ]
                };
            case 'command':
                return {
                    model: config.model,
                    message: prompt,
                    max_tokens: 1000
                };
            default: // OpenAI format
                return {
                    model: config.model,
                    messages: [
                        {
                            role: 'user',
                            content: prompt
                        }
                    ],
                    max_tokens: 1000,
                    temperature: 0.7
                };
        }
    }

    parseAPIResponse(data, config) {
        try {
            // Extract the text content based on provider
            let content;
            if (config.model.includes('claude')) {
                content = data.content[0].text;
            } else if (config.model === 'command') {
                content = data.text;
            } else {
                // OpenAI format
                content = data.choices[0].message.content;
            }

            // Try to parse as JSON first
            try {
                return JSON.parse(content);
            } catch (e) {
                // If not JSON, create a structured response from the text
                return {
                    canLink: content.toLowerCase().includes('true') || content.toLowerCase().includes('yes'),
                    confidence: 'Medium',
                    reasoning: content,
                    organizationMatch: 'See reasoning above',
                    timeOverlap: 'See reasoning above',
                    interactionLikelihood: 'See reasoning above'
                };
            }
        } catch (error) {
            throw new Error('Failed to parse API response: ' + error.message);
        }
    }

    showLLMLoading(message = 'Calling LLM API...') {
        const button = document.getElementById('verify-llm-link');
        button.disabled = true;
        button.innerHTML = `<span class="loading"><span class="spinner"></span>${message}</span>`;
    }

    hideLLMLoading() {
        const button = document.getElementById('verify-llm-link');
        button.disabled = false;
        button.innerHTML = 'Verify with Real LLM';
    }

    displayLLMVerificationResult(result) {
        const resultDiv = document.getElementById('llm-verification-result');
        const contentDiv = document.getElementById('llm-result-content');
        
        // Clear previous classes
        resultDiv.className = 'verification-result llm-verification-result';
        
        // Add appropriate class based on result
        if (result.canLink) {
            resultDiv.classList.add('can-link');
        } else {
            resultDiv.classList.add('cannot-link');
        }
        
        // Update content
        const decision = result.canLink ? 'CAN BE LINKED' : 'CANNOT BE LINKED';
        const icon = result.canLink ? '✅' : '❌';
        
        contentDiv.innerHTML = `
            <div style="text-align: center; margin-bottom: 1rem;">
                <span style="font-size: 2rem;">${icon}</span>
                <div style="font-size: 1.2rem; font-weight: bold; color: ${result.canLink ? '#7B1FA2' : '#C2185B'}; margin-top: 0.5rem;">
                    ${decision}
                </div>
                <div style="font-size: 0.9rem; color: #666; margin-top: 0.25rem;">
                    Confidence: ${result.confidence || 'Medium'}
                </div>
            </div>
            
            <div style="background: #f8f9fa; padding: 1rem; border-radius: 6px; border-left: 4px solid ${result.canLink ? '#9C27B0' : '#E91E63'}; margin-bottom: 1rem;">
                <strong>Overall Reasoning:</strong><br>
                ${result.reasoning}
            </div>
            
            ${result.organizationMatch ? `
            <div style="background: #f0f2ff; padding: 1rem; border-radius: 6px; margin-bottom: 0.5rem;">
                <strong>Organization Analysis:</strong><br>
                ${result.organizationMatch}
            </div>
            ` : ''}
            
            ${result.timeOverlap ? `
            <div style="background: #f0f2ff; padding: 1rem; border-radius: 6px; margin-bottom: 0.5rem;">
                <strong>Time Overlap Analysis:</strong><br>
                ${result.timeOverlap}
            </div>
            ` : ''}
            
            ${result.interactionLikelihood ? `
            <div style="background: #f0f2ff; padding: 1rem; border-radius: 6px;">
                <strong>Interaction Likelihood:</strong><br>
                ${result.interactionLikelihood}
            </div>
            ` : ''}
        `;
        
        // Show the result
        resultDiv.style.display = 'block';
        
        // Scroll to result
        resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    showLLMError(message) {
        const resultDiv = document.getElementById('llm-verification-result');
        const contentDiv = document.getElementById('llm-result-content');
        
        resultDiv.className = 'verification-result llm-verification-result cannot-link';
        contentDiv.innerHTML = `
            <div style="text-align: center; margin-bottom: 1rem;">
                <span style="font-size: 2rem;">⚠️</span>
                <div style="font-size: 1.2rem; font-weight: bold; color: #C2185B; margin-top: 0.5rem;">
                    ERROR
                </div>
            </div>
            <div style="background: #fce4ec; padding: 1rem; border-radius: 6px; border-left: 4px solid #E91E63;">
                ${message}
            </div>
        `;
        
        resultDiv.style.display = 'block';
        resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    clearLLMDemoForm() {
        // Clear all LLM input fields
        ['llm-user1-org', 'llm-user1-start', 'llm-user1-end', 'llm-user1-role', 'llm-user1-details',
         'llm-user2-org', 'llm-user2-start', 'llm-user2-end', 'llm-user2-role', 'llm-user2-details',
         'api-key'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.value = '';
            }
        });
        
        // Reset provider to default
        document.getElementById('api-provider').value = 'openai';
        this.handleProviderChange();
        
        // Hide result
        document.getElementById('llm-verification-result').style.display = 'none';
        
        // Reset button
        this.hideLLMLoading();
    }

    // Union Find Algorithm Demo Methods
    resetUnionFind() {
        this.ufStepCounter = 0;
        this.ufExperiences = [];
        this.ufLinks = [];
        this.unionFind = null;
        
        // Clear the visualization
        if (this.ufSvg) {
            this.ufSvg.selectAll("*").remove();
        }
        
        // Reset stats
        this.updateUnionFindStats();
        
        // Clear step log
        this.clearStepLog();
        
        this.logStep("🔄 RESET COMPLETE: Demo cleared and ready for new experiences. Use 'Add Random Experiences' to begin!", 'info');
    }

    initUnionFindVisualization() {
        if (this.ufSvg) return;
        
        const container = d3.select('#union-find-svg');
        const width = container.node().getBoundingClientRect().width;
        const height = 600;
        
        this.ufSvg = container
            .attr('width', width)
            .attr('height', height);
            
        // Create force simulation with sparser distribution
        this.ufSimulation = d3.forceSimulation()
            .force('link', d3.forceLink().id(d => d.id).distance(100).strength(0.3))
            .force('charge', d3.forceManyBody().strength(-300))
            .force('center', d3.forceCenter(width / 2, height / 2))
            .force('collision', d3.forceCollide(30))
            .force('x', d3.forceX(width / 2).strength(0.05))
            .force('y', d3.forceY(height / 2).strength(0.05));
    }

    addRandomExperiences() {
        this.initUnionFindVisualization();
        
        // Create static graph with 30 nodes and 32 predefined links
        const numNodes = 30;
        const numLinks = 32;
        
        // Generate 30 simple nodes
        for (let i = 0; i < numNodes; i++) {
            const node = {
                id: `node_${i}`,
                label: `Node ${i + 1}`,
                x: Math.random() * (this.ufSvg.attr('width') - 200) + 100,
                y: Math.random() * (this.ufSvg.attr('height') - 200) + 100
            };
            this.ufExperiences.push(node);
        }
        
        // Generate 45 random connections (ensuring no duplicates)
        this.ufPredefinedLinks = [];
        const linkSet = new Set();
        
        while (this.ufPredefinedLinks.length < numLinks) {
            const nodeA = Math.floor(Math.random() * numNodes);
            const nodeB = Math.floor(Math.random() * numNodes);
            
            // Avoid self-links and duplicate links
            if (nodeA !== nodeB) {
                const linkKey = `${Math.min(nodeA, nodeB)}-${Math.max(nodeA, nodeB)}`;
                if (!linkSet.has(linkKey)) {
                    linkSet.add(linkKey);
                    this.ufPredefinedLinks.push({
                        source: nodeA,
                        target: nodeB,
                        discovered: false
                    });
                }
            }
        }
        
        // Initialize Union Find structure
        this.unionFind = new UnionFind(this.ufExperiences.length);
        this.ufCurrentLinkIndex = 0;
        
        this.updateVisualization();
        this.updateUnionFindStats();
        
        this.logStep(`📊 INITIALIZED: Created ${numNodes} nodes with ${numLinks} predefined connections. Click 'Show Final Networks' to reveal all connections!`, 'network');
    }


    canLinkExperiences(exp1, exp2) {
        // Check if organizations match (case insensitive, handle variations)
        const org1 = exp1.organization.toLowerCase();
        const org2 = exp2.organization.toLowerCase();
        
        const orgMatch = org1 === org2 || 
                        this.organizationSimilarity(org1, org2) > 0.8;
        
        if (!orgMatch) return false;
        
        // Check date overlap
        const start1 = new Date(exp1.startDate);
        const end1 = new Date(exp1.endDate);
        const start2 = new Date(exp2.startDate);
        const end2 = new Date(exp2.endDate);
        
        const hasOverlap = start1 <= end2 && start2 <= end1;
        
        return hasOverlap;
    }

    organizationSimilarity(org1, org2) {
        // Simple similarity check for organization names
        if (org1 === org2) return 1.0;
        
        // Check for common abbreviations and variations
        const variations = {
            'google': ['google inc', 'alphabet'],
            'microsoft': ['microsoft corporation', 'msft'],
            'facebook': ['meta', 'facebook inc'],
            'stanford university': ['stanford', 'stanford univ'],
            'mit': ['massachusetts institute of technology'],
            'uc berkeley': ['university of california berkeley', 'berkeley']
        };
        
        for (const [key, values] of Object.entries(variations)) {
            if ((org1.includes(key) || values.some(v => org1.includes(v))) &&
                (org2.includes(key) || values.some(v => org2.includes(v)))) {
                return 0.9;
            }
        }
        
        return 0;
    }

    addLink(exp1, exp2) {
        const link = {
            source: exp1,
            target: exp2,
            new: true
        };
        
        this.ufLinks.push(link);
        
        // Remove 'new' flag after animation
        setTimeout(() => {
            link.new = false;
            this.updateVisualization();
        }, 2000);
    }

    showFinalNetworks() {
        if (this.ufExperiences.length === 0) {
            this.logStep("⚠️ NO NODES: Please add nodes first before showing final networks.", 'info');
            return;
        }
        
        // Instantly discover all remaining links
        while (this.ufCurrentLinkIndex < this.ufPredefinedLinks.length) {
            // Get the next predefined link to discover
            const link = this.ufPredefinedLinks[this.ufCurrentLinkIndex];
            const nodeA = this.ufExperiences[link.source];
            const nodeB = this.ufExperiences[link.target];
            
            // Mark as discovered and connect in Union Find
            link.discovered = true;
            this.unionFind.union(link.source, link.target);
            this.addLink(nodeA, nodeB);
            
            this.ufCurrentLinkIndex++;
        }
        
        this.updateVisualization();
        this.updateUnionFindStats();
        
        this.logStep(`⚡ INSTANT COMPLETION: Revealed all ${this.ufPredefinedLinks.length} connections. Final network structure achieved!`, 'complete');
    }

    updateVisualization() {
        if (!this.ufSvg || this.ufExperiences.length === 0) return;
        
        // Update nodes
        const nodes = this.ufSvg.selectAll('.uf-node')
            .data(this.ufExperiences, d => d.id);
            
        nodes.enter()
            .append('circle')
            .attr('class', 'uf-node')
            .attr('r', 12)
            .merge(nodes)
            .attr('class', d => this.getNodeClass(d))
            .style('fill', d => this.getNodeColor(d))
            .on('click', (event, d) => this.showExperienceTooltip(event, d))
            .call(d3.drag()
                .on('start', (event, d) => this.ufDragStarted(event, d))
                .on('drag', (event, d) => this.ufDragged(event, d))
                .on('end', (event, d) => this.ufDragEnded(event, d)));
            
        nodes.exit().remove();
        
        // Update labels (node label)
        const userLabels = this.ufSvg.selectAll('.uf-user-label')
            .data(this.ufExperiences, d => d.id);
            
        userLabels.enter()
            .append('text')
            .attr('class', 'uf-user-label')
            .merge(userLabels)
            .text(d => d.label || d.userId)
            .attr('dy', -15)
            .attr('text-anchor', 'middle')
            .style('font-size', '10px')
            .style('font-weight', 'normal')
            .style('fill', '#333');
            
        userLabels.exit().remove();

        // Remove organization labels since we're using simple nodes
        
        // Update links
        const links = this.ufSvg.selectAll('.uf-link')
            .data(this.ufLinks);
            
        links.enter()
            .append('line')
            .attr('class', 'uf-link')
            .merge(links)
            .attr('class', d => d.new ? 'uf-link new-link' : 'uf-link');
            
        links.exit().remove();
        
        // Update simulation
        this.ufSimulation.nodes(this.ufExperiences);
        this.ufSimulation.force('link').links(this.ufLinks);
        this.ufSimulation.alpha(0.1).restart();
        
        // Set up simulation tick with boundary constraints
        this.ufSimulation.on('tick', () => {
            const width = +this.ufSvg.attr('width');
            const height = +this.ufSvg.attr('height');
            const margin = 50;
            
            // Apply boundary constraints to nodes
            this.ufExperiences.forEach(d => {
                d.x = Math.max(margin, Math.min(width - margin, d.x));
                d.y = Math.max(margin, Math.min(height - margin, d.y));
            });
            
            this.ufSvg.selectAll('.uf-node')
                .attr('cx', d => d.x)
                .attr('cy', d => d.y);
                
            this.ufSvg.selectAll('.uf-user-label')
                .attr('x', d => d.x)
                .attr('y', d => d.y);

                
            this.ufSvg.selectAll('.uf-link')
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);
        });
    }

    getNodeClass(experience) {
        const index = this.ufExperiences.indexOf(experience);
        const componentSize = this.unionFind ? this.unionFind.getComponentSize(index) : 1;
        
        let sizeClass;
        if (componentSize === 1) sizeClass = 'isolated';
        else if (componentSize <= 3) sizeClass = 'small-network';
        else if (componentSize <= 6) sizeClass = 'medium-network';
        else sizeClass = 'large-network';
        
        return `uf-node ${sizeClass}`;
    }

    getNodeColor(experience) {
        const index = this.ufExperiences.indexOf(experience);
        const componentSize = this.unionFind ? this.unionFind.getComponentSize(index) : 1;
        
        if (componentSize === 1) return '#ff6b6b';
        else if (componentSize <= 3) return '#4ecdc4';
        else if (componentSize <= 6) return '#45b7d1';
        else return '#96ceb4';
    }

    showExperienceTooltip(event, experience) {
        const tooltip = d3.select('body').append('div')
            .attr('class', 'tooltip')
            .style('opacity', 0)
            .style('position', 'absolute')
            .style('background', 'rgba(0, 0, 0, 0.8)')
            .style('color', 'white')
            .style('padding', '10px')
            .style('border-radius', '5px')
            .style('pointer-events', 'none')
            .style('font-size', '12px');

        const index = this.ufExperiences.indexOf(experience);
        const componentSize = this.unionFind ? this.unionFind.getComponentSize(index) : 1;
        
        const networkStatus = componentSize === 1 ? '🔴 Isolated' : 
                          componentSize <= 3 ? '🔵 Small Network' :
                          componentSize <= 6 ? '🔷 Medium Network' : '🟢 Large Network';
        
        tooltip.html(`
            <div style="border-bottom: 1px solid #666; padding-bottom: 5px; margin-bottom: 5px;">
                <strong style="color: #feca57;">${experience.label || experience.userId}</strong>
            </div>
            <div style="margin-top: 8px; padding-top: 5px;">
                <strong>Network Status:</strong> ${networkStatus}<br>
                <strong>Component Size:</strong> ${componentSize} ${componentSize === 1 ? 'node' : 'nodes'}<br>
                <strong style="color: #4CAF50;">Confidence Score: ${componentSize}</strong>
            </div>
        `)
        .style('left', (event.pageX + 10) + 'px')
        .style('top', (event.pageY - 10) + 'px')
        .transition()
        .duration(200)
        .style('opacity', 1);

        setTimeout(() => {
            tooltip.transition()
                .duration(200)
                .style('opacity', 0)
                .remove();
        }, 3000);
    }

    updateUnionFindStats() {
        const totalExperiences = this.ufExperiences.length;
        const connectedComponents = this.unionFind ? this.unionFind.getComponentCount() : totalExperiences;
        const linksFound = this.ufLinks.length;
        const largestNetwork = this.unionFind ? this.unionFind.getLargestComponentSize() : (totalExperiences > 0 ? 1 : 0);
        
        document.getElementById('total-experiences').textContent = totalExperiences;
        document.getElementById('connected-components').textContent = connectedComponents;
        document.getElementById('links-found').textContent = linksFound;
        document.getElementById('largest-network').textContent = largestNetwork;
    }

    logStep(message, type = 'info') {
        const stepLog = document.getElementById('step-log');
        const stepEntry = document.createElement('div');
        
        // Add appropriate class based on type
        let className = 'step-entry highlight';
        if (type === 'link') className += ' link-step';
        else if (type === 'network') className += ' network-step';
        else if (type === 'complete') className += ' complete-step';
        
        stepEntry.className = className;
        
        this.ufStepCounter++;
        
        stepEntry.innerHTML = `
            <span class="step-number">${this.ufStepCounter}</span>
            <span class="step-description">${message}</span>
            <span class="step-time">${new Date().toLocaleTimeString()}</span>
        `;
        
        stepLog.appendChild(stepEntry);
        
        // Remove highlight after animation
        setTimeout(() => {
            stepEntry.classList.remove('highlight');
        }, 3000);
        
        // Keep only last 25 steps
        while (stepLog.children.length > 25) {
            stepLog.removeChild(stepLog.firstChild);
        }
        
        stepLog.scrollTop = stepLog.scrollHeight;
    }

    clearStepLog() {
        const stepLog = document.getElementById('step-log');
        stepLog.innerHTML = `
            <div class="step-entry">
                <span class="step-number">1.</span>
                <span class="step-description">Click "Add Random Experiences" to create isolated user experiences</span>
            </div>
            <div class="step-entry">
                <span class="step-number">2.</span>
                <span class="step-description">Use "Start Auto Linking" or "Link One Step" to discover connections</span>
            </div>
            <div class="step-entry">
                <span class="step-number">3.</span>
                <span class="step-description">Watch as small groups merge into larger experience networks</span>
            </div>
        `;
        
        this.ufStepCounter = 0;
    }

    // Union Find specific drag handlers
    ufDragStarted(event, d) {
        if (!event.active) this.ufSimulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
    }

    ufDragged(event, d) {
        const width = +this.ufSvg.attr('width');
        const height = +this.ufSvg.attr('height');
        const margin = 50;
        
        d.fx = Math.max(margin, Math.min(width - margin, event.x));
        d.fy = Math.max(margin, Math.min(height - margin, event.y));
    }

    ufDragEnded(event, d) {
        if (!event.active) this.ufSimulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
    }
}

/**
 * Union Find Data Structure Implementation
 * 
 * Efficient disjoint-set data structure for tracking connected components.
 * Used to demonstrate how isolated experiences merge into professional networks.
 * 
 * Key optimizations:
 * - Path compression: Flattens tree structure during find operations
 * - Union by rank: Keeps trees balanced by merging smaller into larger
 * - Component tracking: Maintains network sizes efficiently
 * 
 * Time complexity: O(α(n)) amortized, where α is inverse Ackermann function
 */
class UnionFind {
    constructor(n) {
        this.parent = Array.from({ length: n }, (_, i) => i);
        this.rank = new Array(n).fill(0);
        this.componentSizes = new Array(n).fill(1);
        this.componentCount = n;
    }

    find(x) {
        if (this.parent[x] !== x) {
            this.parent[x] = this.find(this.parent[x]); // Path compression
        }
        return this.parent[x];
    }

    union(x, y) {
        const rootX = this.find(x);
        const rootY = this.find(y);

        if (rootX !== rootY) {
            // Union by rank
            if (this.rank[rootX] < this.rank[rootY]) {
                this.parent[rootX] = rootY;
                this.componentSizes[rootY] += this.componentSizes[rootX];
            } else if (this.rank[rootX] > this.rank[rootY]) {
                this.parent[rootY] = rootX;
                this.componentSizes[rootX] += this.componentSizes[rootY];
            } else {
                this.parent[rootY] = rootX;
                this.componentSizes[rootX] += this.componentSizes[rootY];
                this.rank[rootX]++;
            }
            this.componentCount--;
            return true;
        }
        return false;
    }

    connected(x, y) {
        return this.find(x) === this.find(y);
    }

    getComponentSize(x) {
        const root = this.find(x);
        return this.componentSizes[root];
    }

    getComponentCount() {
        return this.componentCount;
    }

    getLargestComponentSize() {
        let maxSize = 0;
        for (let i = 0; i < this.parent.length; i++) {
            if (this.parent[i] === i) { // Is a root
                maxSize = Math.max(maxSize, this.componentSizes[i]);
            }
        }
        return maxSize;
    }
}

// Initialize the visualization when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new NetworkVisualization();
});