var CtyptoM = require('secret');
var UT = require('util');
var handle;
// var self = this;

handle = {

  nfc: null,
  /// MifareClassic实例
  mifare: null,
  /// 卡UID ，发现标签的时候查询
  uid: [0x11,0x22,0x33,0x44],
  /// 密钥A
  keyA: [0xff,0xff,0xff,0xff,0xff,0xff],
  /// 清空卡片需要用到的密钥
  newKeyA: [0xff,0xff,0xff,0xff,0xff,0xff],
  // newKeyA: [0x4c,0x4b,0x4c,0x4f,0x43,0x4b],
  /// 创建NFC 实例
  initNFC (callback) {
    var self = this
    //获取nfc对象实例
    const nfcAdapter = wx.getNFCAdapter();
    nfcAdapter.startDiscovery({
      success: function (res) {
        console.log('NFC发现标签', res);
        console.log(res);
      },
      fail: function (err) {
        console.error('NFC发现标签失败', err);
      }
    });

    nfcAdapter.onDiscovered(function (res) {
      console.log(res);
      const id = UT.hexString(res.id).toUpperCase()

      wx.setStorageSync('cardNumber', id)

      //这里是检测到卡号就显示出来，正式上线的时候可以不用显示卡号
      // wx.showToast({
      //   title: id+"---",
      //   icon: 'none'
      // })


      /// 接收卡uid
      self.uid = UT.hexStringToUint8Array(id)
      /// 发现标签回调
      // typeof callback == 'function' && callback()

      // ✅ 关键：把数据传出去
    if (typeof callback === 'function') {
      callback({
        id: id,
        uid: self.uid,
        raw: res
      })
    }

    });

    this.nfc = nfcAdapter
    //获取MifareClassic实例，实例支持MIFARE Classic标签的读写
    this.mifare = nfcAdapter.getMifareClassic();

    
    
  },





  /**
 * 读取单个block
 * @param {*} blockIndex 块号
 * @param {*} callback 返回数据
 */
readBlock: function (blockIndex, callback) {
  var self = this

  // M1读指令：0x30 + blockIndex
  let cmd = new Uint8Array([0x30, blockIndex])

  this.mifare.transceive({
    data: cmd.buffer,
    success: function (res) {

      // console.log(res.data)
      let data = new Uint8Array(res.data)
      console.log('读取block', blockIndex, data)

      // console.log(data)

      typeof callback === 'function' && callback(data)
      
    },
    fail: function (err) {
      console.log('读取block失败', err)
    }
  })
},


/**
 * 读取第5扇区数据（block 20~22）
 * @param {*} callblock 回调返回数据
 */
readSector5: function (callblock) {
  var self = this

  this.connectTag(function () {
    console.log('连接成功')

    // 先认证第5扇区
    self.verifySector(5, 2, function (sector, result) {

      if (!result) {
        wx.showToast({
          title: '认证失败',
          icon: 'none'
        })
        return
      }

      console.log(result)

      console.log('认证成功，开始读取')

      let resultStr = ''

      // 第5扇区起始 block = 20
      let startBlock = 5 * 4

      // 依次读取 3 个 block（20,21,22）
      self.readBlock(startBlock, function (data1) {

        self.readBlock(startBlock + 1, function (data2) {

          self.readBlock(startBlock + 2, function (data3) {


            resultStr =
              self.byteToHex(data1) +
              self.byteToHex(data2) +
              self.byteToHex(data3)

            console.log('第5扇区数据:', resultStr)

            typeof callblock === 'function' && callblock(resultStr)

            if (typeof callback === 'function') {
              callback({
                resultStr: resultStr
              })
            }

            self.mifare.close()
          })
        })
      })
    })
  })
},


  // 🔧 byte转字符串
  // byteToString(arr) {
  //   return String.fromCharCode.apply(null, arr).replace(/\0/g, '')
  // },
  byteToHex(arr) {
    return Array.from(arr)
      .map(b => b.toString(16).padStart(2, '0').toUpperCase())
      .join(' ')
  },
  

  // 🔧 hex转字符串（UID用）
  hexToString(buffer) {
    return Array.prototype.map.call(new Uint8Array(buffer), x => ('00' + x.toString(16)).slice(-2)).join('').toUpperCase()
  },

  /// 连接标签
  connectTag(callblock) {
    //进行连接
    this.mifare.connect({
      success: (res) => {
        typeof callblock == 'function' && callblock()
      },
      fail: (err) => {
        console.log('连接失败', err);
        // wx.showToast({
        //   title: '连接失败',
        //   icon: 'none'
        // });
      },
    });
  },

 
  /// 
  /**
   * 初始状态认证扇区，通过认证后才能进行读写操作 尝试两次验证：第一次是默认密码，第二次是写了AB秘钥的
   * @param {*} sector 扇区
   * @param {*} count 认证的次数
   * @param {*} callblock 回调
   */
  verifySector(sector,count, callblock) {
    var self = this
    /// 扇区验证指令
    let shanqu = UT.buildSectorCommand(sector)
    var key = self.keyA
    if (count === 1) {
      key = self.newKeyA
    }
    let newCardPsd = [...self.uid,...key] // [0x11,0x22,0x33,0x44,0xff, 0xff, 0xff, 0xff, 0xff, 0xff] //转换命令格式
    // [...shanqu,...newCardPsd] //把查询扇区的初始跟查询ID拼接到一起
    var arrayBuffer = new Uint8Array([...shanqu,...newCardPsd]).buffer
    //进行认证
    this.mifare.transceive({
      data: arrayBuffer,
      success: (authRes) => {
        console.log('认证成功', authRes);
        self.mifare.isConnected({
          success: function (isConnected) {
            /// 写入数据
            typeof callblock == 'function' && callblock(sector, true)
          }
        })
      },
      fail: (err) => {
        console.log('认证失败', err);
        if (count === 0) {
          self.verifySector(sector, 1, function (sector, result) {
            typeof callblock == 'function' && callblock(sector, result)
          })
        } else {
          typeof callblock == 'function' && callblock(sector, false)
        }
        
      }
    });
  },

  /// 
  /**
   * 已修改秘钥的扇区认证，通过认证后才能进行读写操作
   * @param {*} sector 扇区
   * @param {*} count 认证次数
   * @param {*} callblock 回调
   */
  initVerifySector(sector,count, callblock) {
    var self = this
    /// 扇区验证指令
    let shanqu = UT.buildSectorCommand(sector)
    var key = self.keyA
    if (count === 1) {
      key = self.newKeyA
    }
    let newCardPsd = [...self.uid,...key] // [0x11,0x22,0x33,0x44,0xff, 0xff, 0xff, 0xff, 0xff, 0xff] //转换命令格式
    // [...shanqu,...newCardPsd] //把查询扇区的初始跟查询ID拼接到一起
    var arrayBuffer = new Uint8Array([...shanqu,...newCardPsd]).buffer
    //进行认证
    this.mifare.transceive({
      data: arrayBuffer,
      success: (authRes) => {
        console.log('认证成功', authRes);
        self.mifare.isConnected({
          success: function (isConnected) {
            /// 写入数据
            typeof callblock == 'function' && callblock(sector, true)
          }
        })
      },
      fail: (err) => {
        console.log('认证失败', err);
        if (count === 0) {
          self.initVerifySector(sector, 1, function (sector, result) {
            typeof callblock == 'function' && callblock(sector, result)
          })
        } else {
          typeof callblock == 'function' && callblock(sector, false)
        }
      }
    });
  },
  // 
  /**
   * 写入块数据
   * @param {*} buffer 写入的buffer
   * @param {*} callblock 回调
   */
  writeSector: function (buffer, callblock) {
    /// 写入数据
    this.mifare.transceive({
      data: buffer,
      success: function (res) {
        typeof callblock == 'function' && callblock()
      },
      fail: function (err) {
        console.log('失败', err);
        wx.showToast({
          title: '写入失败',
          icon: 'error'
        });
      }
    })

  },
  /// 
  /**
   * 制作升级卡
   * @param {*} sector 扇区
   * @param {*} blockIndex 扇区下的块下标
   * @param {*} callblock 回调
   */
  writeUpgradeCard: function (sector, blockIndex,callblock) {
    var self = this
    this.connectTag( function () {
      console.log('连接成功');
      self.verifySector(parseInt(sector),0, function (sector, result) {
        if (result === false) {
          wx.showToast({
            title: '认证失败!',
            icon: 'none'
          });
          return
        }
        console.log('验证成功');
        var typeArray = new Uint8Array([0x44,0x46,0x55,...self.uid])
        let md5String = CtyptoM.HexMD5(typeArray);
        var value = 'A3' + md5String.slice(0, 30)

        
        
        var comBuffer = UT.buildWriteData(sector,blockIndex, value)
        /// 写入数据
        self.writeSector(comBuffer, function () {
          var buffer = UT.buildWriteData(sector,blockIndex+3, 'FFFFFFFFFFFFFF078069FFFFFFFFFFFF')//4C4B4C4F434BFF0780694C4B4C4F434B
          ///修改扇区秘钥
          self.writeSector(buffer, function () {
            typeof callblock == 'function' && callblock()
            self.mifare.close()
          })
        })
      })
    })
  },
  /// 
  /**
   * 制作测试卡
   * @param {*} sector 扇区
   * @param {*} blockIndex 扇区下对应的块下标
   * @param {*} F 卡类型
   * @param {*} callblock 回调
   */
  weiteFCard: function (sector, blockIndex, F ,callblock) {
    var self = this
    this.connectTag( function () {
      console.log('连接成功');
      self.verifySector(parseInt(sector),0, function (sector, result) {
        if (result === false) {
          wx.showToast({
            title: '认证失败!',
            icon: 'none'
          });
          return
        }
        console.log('验证成功');
        var typeArray = new Uint8Array([0x46,0x41,0x43,...self.uid])
        let md5String = CtyptoM.HexMD5(typeArray);
        //var value = 'A4' + F + md5String.slice(0, 28)
        console.log('验证成功');
        var value="A4000152698D8880000000698BEA1A040F27B91D";
        
        // 前 32 位
        var part1 = value.slice(0, 32);

        //0E5A435A

        // 后 8 位
        var part2 = value.slice(32);

        var part3 = '123456';

        var comBuffer1 = UT.buildWriteData(sector,blockIndex, part1)
        var comBuffer2 = UT.buildWriteData(sector,blockIndex+1, part2)
        var comBuffer3 = UT.buildWriteData(sector,blockIndex+2, part3)

        self.writeSector(comBuffer1, function () {
          ///修改扇区秘钥
          var buffer = UT.buildWriteData(sector,blockIndex, part1)
          self.writeSector(buffer, function () {
            typeof callblock == 'function' && callblock()
            //self.mifare.close()
          })
        })

        self.writeSector(comBuffer2, function () {
          ///修改扇区秘钥
          var buffer = UT.buildWriteData(sector,blockIndex+1, part2)
          self.writeSector(buffer, function () {
            typeof callblock == 'function' && callblock()
            //self.mifare.close()
          })
        })

        
        
        self.writeSector(comBuffer3, function () {
          var buffer = UT.buildWriteData(sector,blockIndex+2, part3)//4C4B4C4F434BFF0780694C4B4C4F434B'4C4B4C4F434BFF0780694C4B4C4F434B')
          ///修改扇区秘钥
          self.writeSector(buffer, function () {
            typeof callblock == 'function' && callblock()
            self.mifare.close()
          })
        })

        /// 写入数据
        // self.writeSector(comBuffer, function () {
        //   var buffer = UT.buildWriteData(sector,blockIndex+2, 'FFFFFFFFFFFFFF078069FFFFFFFFFFFF')//4C4B4C4F434BFF0780694C4B4C4F434B'4C4B4C4F434BFF0780694C4B4C4F434B')
        //   ///修改扇区秘钥
        //   self.writeSector(buffer, function () {
        //     typeof callblock == 'function' && callblock()
        //     self.mifare.close()
        //   })
        // })
      })
    })
  },



  /**
   * 制作测试卡
   * @param {*} sector 扇区
   * @param {*} blockIndex 扇区下对应的块下标
   * @param {*} F 卡类型
   * @param {*} callblock 回调
   * @param {*} val 指令
   * @param {*} password 密码
   */
  weiteFCardV2: function (sector, blockIndex, F ,val,password,callblock) {
    var self = this
    this.connectTag( function () {
      console.log('连接成功');
      self.verifySector(parseInt(sector),0, function (sector, result) {
        if (result === false) {
          wx.showToast({
            title: '认证失败!',
            icon: 'none'
          });
          return
        }

        console.log('指令'+val);
        console.log('密码'+password);
        console.log('验证成功');
        var typeArray = new Uint8Array([0x46,0x41,0x43,...self.uid])
        let md5String = CtyptoM.HexMD5(typeArray);
        //var value = 'A4' + F + md5String.slice(0, 28)
        console.log('验证成功'+val);
        //var value="A4000152698D8880000000698BEA1A040F27B91D";
        var value=val;
        
        // 前 32 位
        var part1 = value.slice(0, 32);

        //0E5A435A

        // 后 8 位
        var part2 = value.slice(32);

        //var part3 = "123456";
        var part3 = password;

        var comBuffer1 = UT.buildWriteData(sector,blockIndex, part1)
        var comBuffer2 = UT.buildWriteData(sector,blockIndex+1, part2)
        var comBuffer3 = UT.buildWriteData(sector,blockIndex+2, part3)

        self.writeSector(comBuffer1, function () {
          ///修改扇区秘钥
          var buffer = UT.buildWriteData(sector,blockIndex, part1)
          self.writeSector(buffer, function () {
            typeof callblock == 'function' && callblock()
            //self.mifare.close()
          })
        })

        self.writeSector(comBuffer2, function () {
          ///修改扇区秘钥
          var buffer = UT.buildWriteData(sector,blockIndex+1, part2)
          self.writeSector(buffer, function () {
            typeof callblock == 'function' && callblock()
            //self.mifare.close()
          })
        })

        
        
        self.writeSector(comBuffer3, function () {
          var buffer = UT.buildWriteData(sector,blockIndex+2, part3)//4C4B4C4F434BFF0780694C4B4C4F434B'4C4B4C4F434BFF0780694C4B4C4F434B')
          ///修改扇区秘钥
          self.writeSector(buffer, function () {
            typeof callblock == 'function' && callblock()
            self.mifare.close()
          })
        })

        
      })
    })
  },

  /// 清空卡片
  clearAllBlock: function () {
    var self = this
    this.connectTag( function () {
      console.log('连接成功');
      self.clearSector(0)
    })
  },

  /// 轮询并验证所有扇区，将认证成功的扇区恢复到初始数据状态
  clearSector:function (sec) {
    var self = this
    self.initVerifySector(sec,0, function (sector, result) {
      if (result === false) {
        if (sector < 15) {
          self.clearSector(sector+1)
        } else {
          wx.showToast({
            title: '已清除所有数据',
            icon: 'none'
          });
          self.mifare.close()
        }
        return
      }
      console.log('开始初始化')
      self.initAllSector(sector, function () {
        if (sector < 15) {
          self.clearSector(sector+1)
        } else {
          wx.showToast({
            title: '已清除所有数据',
            icon: 'none'
          });
          self.mifare.close()
        }
      })
    })
  },

  /// 对扇区的所有块恢复到初始数据状态
  initAllSector: function (sec, callblock) {
    console.log(sec)
    var self = this
    for (let index = 0; index < 4; index++) {
      if (index < 3) {
        var comBuffer = UT.buildWriteData(sec,index, 'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF')
        self.writeSector(comBuffer, function () {})
      } else {
        var comBuffer = UT.buildWriteData(sec,index, 'FFFFFFFFFFFFFF078069FFFFFFFFFFFF')
        self.writeSector(comBuffer, function () {
          typeof callblock == 'function' && callblock()
        })
      }
    }
  },

  onUnload() {
    this.nfc.offDiscovered(() => { })
    this.nfc.stopDiscovery()
    this.mifare.close()
  },
}

module.exports = handle;